import * as stylex from '@stylexjs/stylex';
import { scriptLang } from '../i18n/locale';
import { formatPostDate, youTubeEmbedUrl, youTubeWatchUrl, type PostVideo } from './posts';
import { embed } from '../styles/blog.stylex';
import { useMessages } from '../i18n/messages';
import { embedMessages } from './embed.messages';

/**
 * A responsive 16:9 player on YouTube's privacy-enhanced domain. It loads lazily,
 * never autoplays, and always offers a plain link to the original video.
 * The iframe is built only from a validated video ID; raw HTML frames remain disabled.
 */
export function YouTubeEmbed({ video }: { video: PostVideo }) {
  const t = useMessages(embedMessages);
  return (
    <figure {...stylex.props(embed.figure)}>
      <div {...stylex.props(embed.frame)}>
        <iframe
          src={youTubeEmbedUrl(video.youtubeId)}
          title={t.videoTitle(video.title)}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          {...stylex.props(embed.iframe)}
        />
      </div>
      <figcaption {...stylex.props(embed.caption)}>
        <span lang="en" {...stylex.props(embed.captionLabel)}>{t.source}</span>
        <a href={youTubeWatchUrl(video.youtubeId)} target="_blank" rel="noopener noreferrer" {...stylex.props(embed.link)}>
          <span lang={scriptLang(video.title)}>{video.title}</span>
          <span lang="en" {...stylex.props(embed.external)}> {t.newTab}</span>
        </a>
        {video.publishedAt && (
          <span lang="en" {...stylex.props(embed.captionLabel)}>
            {t.published} <time dateTime={video.publishedAt}>{formatPostDate(video.publishedAt)}</time>
          </span>
        )}
      </figcaption>
    </figure>
  );
}
