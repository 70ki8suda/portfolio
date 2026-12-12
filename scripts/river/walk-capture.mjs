// node scripts/river/walk-capture.mjs .dream-loop
// Inputs: data/007/07_04.bvh and data/008/08_04.bvh from
// https://github.com/una-dinosauria/cmu-mocap/tree/09a07f54f3bbb58797325f009282d0b2048a2871
// BVH conversion by Bruce Hahne, cgspeed.com (see READMEFIRST.txt).
// The data used in this project was obtained from mocap.cs.cmu.edu.
// The database was created with funding from NSF EIA-0196217.
import { readFileSync, writeFileSync } from 'node:fs'
import { AnimationMixer, Vector3, MathUtils } from 'three'
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js'

const { lerp, smoothstep, euclideanModulo } = MathUtils
const count = 48
const up = new Vector3(0, 1, 0)
const average = (values) => values.reduce((a, b) => a + b, 0) / values.length
const slope = (a, b) => Math.atan2(b.z - a.z, a.y - b.y)

// Frame zero in these files is a T-pose. Select an interior stride between
// successive forward reaches of the left ankle, plus handles for blending.
function extract(id, start, right, end) {
  const file = readFileSync(process.argv[2] + '/' + id + '.bvh', 'utf8')
  const { skeleton, clip } = new BVHLoader().parse(file)
  const hips = skeleton.bones[0], mixer = new AnimationMixer(hips)
  mixer.clipAction(clip).play()
  const duration = end - start
  function sample(t) {
    mixer.setTime((start + t * duration) * clip.tracks[0].times[1])
    hips.updateMatrixWorld(true)
    return Object.fromEntries(skeleton.bones.map(b => [b.name, new Vector3().setFromMatrixPosition(b.matrixWorld)]))
  }
  const travel = sample(1).Hips.sub(sample(0).Hips)
  const yaw = Math.atan2(travel.x, travel.z)
  const length = Math.hypot(travel.x, travel.z)
  function pose(t) {
    const frame = sample(t)
    for (const v of Object.values(frame)) v.applyAxisAngle(up, -yaw)
    // Remove drift in the capture volume, preserving the lateral weight shift.
    for (const v of Object.values(frame)) v.y -= travel.y * t
    return frame
  }
  const frames = Array.from({ length: count }, (_, i) => {
    const t = i / count
    if (t >= .09 && t <= .91) return pose(t)
    const u = t > .5 ? t - 1 : t
    const a = pose(u), b = pose(u + 1)
    for (const key in a) {
      b[key].z -= length
      a[key].lerp(b[key], 1 - smoothstep(u, -.09, .09))
    }
    return a
  })
  const mean = fn => average(frames.map(fn))
  const center = mean(r => r.Hips.x), level = mean(r => r.Hips.y)
  const scale = .91 / mean(r => r.LeftUpLeg.distanceTo(r.LeftLeg) + r.LeftLeg.distanceTo(r.LeftFoot))
  const pelvis = r => r.LeftUpLeg.clone().sub(r.RightUpLeg)
  const chest = r => r.LeftArm.clone().sub(r.RightArm)
  const twist = v => Math.atan2(v.z, v.x)
  const roll = v => Math.atan2(v.y, v.x)
  const body = [r => twist(pelvis(r)), r => twist(chest(r)), r => roll(chest(r))]
  const neutral = body.map(mean)
  const legs = ['Left', 'Right'].map((side, index) => {
    const phase = i => euclideanModulo(i / count - (index ? (right - start) / duration : 0), 1)
    const foot = r => r[side + 'Foot']
    const pitch = r => Math.PI / 2 - slope(foot(r), r[side + 'ToeBase'])
    const flat = frames.filter((_, i) => phase(i) > .15 && phase(i) < .37)
    const floor = average(flat.map(r => foot(r).y)), sole = average(flat.map(pitch))
    return (r, i) => {
      const p = phase(i)
      const upper = r[side + 'Arm'], elbow = r[side + 'ForeArm'], hand = r[side + 'Hand']
      // In stance replace marker drift with exactly one stride of backwards
      // travel per cycle. Blend back into the recorded swing past toe-off.
      const swing = smoothstep(p, .54, .72) * (1 - smoothstep(p, .84, .975))
      const reach = (foot(r).z - r.Hips.z) / length
      // Bring the forward swing to its apex before heel strike. Continuing
      // the stance line into the air would yank the pelvis down at full reach.
      const contact = p < .84 ? .273 - p : .273 + (1 - p) - 13 * (1 - p) ** 2
      const z = lerp(contact, reach, swing)
      const lift = Math.max(0, (foot(r).y - floor) * scale) * smoothstep(p, .54, .68) * (1 - smoothstep(p, .93, 1))
      const angle = (pitch(r) - sole) * (1 - smoothstep(p, .045, .15) + smoothstep(p, .39, .53))
      return [z, lift, angle, slope(upper, elbow), slope(elbow, hand)]
    }
  })
  return frames.map((r, i) => [
    (r.Hips.x - center) * scale, (r.Hips.y - level) * scale,
    ...body.map((fn, k) => fn(r) - neutral[k]),
    ...legs.flatMap(leg => leg(r, i)),
  ].map(x => +x.toFixed(5)))
}

const walks = [extract('07_04', 47, 139, 226), extract('08_04', 193, 271, 351)]
writeFileSync('experiments/river/walks.json', JSON.stringify(walks).replaceAll('],[', '],\n[') + '\n')
