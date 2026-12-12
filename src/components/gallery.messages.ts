import { defineMessages } from '../i18n/messages';

export const galleryMessages = defineMessages({
  ja: {
    walk: '水庭区を歩く',
    headingArt: '済生利民',
    headingSub: '— Blueprints for a Shared Future',
    items: {
      'plant-factory': {
        title: '生命を育む植物工場',
        alt: '白く明るい植物工場の内部。天井の搬送レールから苗の棚が吊られ、ロボットアームが水耕栽培の野菜を世話している。通路の脇には花の咲く木々と小さな滝のある流れがあり、鹿が歩き、鳥が飛んでいる。端末を操作する人と、通路を歩く人がいる。',
      },
      'garden-city': {
        title: '緑と暮らす田園都市',
        alt: '山並みを望む緑の田園都市。手前の橋の上で二人が景色を眺め、小川の両側に花畑と野菜畑が広がる。左にはロボットが働く開放的な食堂と栽培施設、奥には太陽光パネルを載せた工房と高架を走る乗り物、点在する家々が見える。木陰で鹿が休み、枝に鳥がとまっている。',
      },
    } as Record<string, { title: string; alt: string }>,
    openLarge: (title: string) => `${title}（画像を大きく表示）`,
    close: '拡大表示を閉じる',
    zoom: '高さいっぱいに拡大して横に動かす',
    zoomedLabel: '全体',
    zoomLabel: '拡大',
  },
  en: {
    walk: 'Walk through River Gardens',
    headingArt: '済生利民',
    headingSub: '— Blueprints for a Shared Future',
    items: {
      'plant-factory': {
        title: 'A plant factory that nurtures life',
        alt: 'The bright white interior of a plant factory. Shelves of seedlings hang from conveyor rails on the ceiling while robotic arms tend hydroponic vegetables. Beside the aisle, flowering trees and a small stream with a waterfall run along the path; deer walk and birds fly. One person works at a terminal and another walks down the aisle.',
      },
      'garden-city': {
        title: 'A garden city that lives with greenery',
        alt: 'A green garden city with mountains in the distance. Two people look out over the view from a bridge in the foreground, and flower and vegetable fields spread along both banks of a stream. On the left are an open dining hall and a growing facility where robots work; further back are a workshop with solar panels, an elevated vehicle line and scattered houses. A deer rests in the shade and birds perch on the branches.',
      },
    } as Record<string, { title: string; alt: string }>,
    openLarge: (title: string) => `${title} (view larger image)`,
    close: 'Close the enlarged view',
    zoom: 'Zoom to full height and pan sideways',
    zoomedLabel: 'Fit',
    zoomLabel: 'Zoom',
  },
});
