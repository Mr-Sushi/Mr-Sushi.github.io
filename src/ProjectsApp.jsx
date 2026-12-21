import {useEffect} from 'react';
import SiteHeader from './SiteHeader.jsx';
import data from './data/xinshu.json';
import {useLanguage} from './i18n.jsx';
import './styles/Albums.css';
import './styles/Projects.css';

function PublicationLink({url, children, className}) {
  if (!url) return children;
  return <a href={url} className={className} target="_blank" rel="noreferrer">{children}</a>;
}

function Award({label}) {
  return <span className="project-award" role="img" aria-label={label} title={label} tabIndex={0}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2v1a5 5 0 0 0 5 5M18 5h4v1a5 5 0 0 1-5 5M12 15v4m-4 2h8m-6-2h4"/>
    </svg>
  </span>;
}

function Project({paper, zh, t, first}) {
  const {title, date, url, figure, venueCode, award, correspondingAuthor, accepted} = paper;
  const parts = paper.description.split('\n\n');
  const venue = parts.pop();
  const authors = parts.join(' ').split(/,\s*/).filter(Boolean);
  return <article id={paper.id}>
    <div className="project-figure">
      <PublicationLink url={url}>
        <img src={figure} alt={title} loading={first ? 'eager' : 'lazy'} decoding="async" />
      </PublicationLink>
    </div>
    <div>
      <div className="publication-labels">
        <span className="venue-badge">{venueCode} {date}</span>
        {award && <Award label={t(award,'最佳论文奖')} />}
        {accepted && <span className="paper-status">{t('Full Paper · Accepted, awaiting publication','长文 · 已录用，待发表')}</span>}
      </div>
      <h2><PublicationLink url={url}>{title}</PublicationLink></h2>
      {authors.length > 0 && <p className="project-authors">{authors.map((name,i) =>
        <span key={name}>{i > 0 && ', '}{name === correspondingAuthor
          ? <strong>{name}<sup>*</sup></strong> : name}</span>)}</p>}
      {correspondingAuthor && <p className="author-note">* {t('Corresponding author','通讯作者')}</p>}
      {zh && <p className="project-summary">{paper.summaryZh}</p>}
      <p className="project-meta">{accepted ? t('ACM Conference on Human Factors in Computing Systems','ACM 人机交互国际会议') : venue}</p>
      {url && <PublicationLink url={url} className="project-link">{t('VIEW PUBLICATION ↗︎','查看论文 ↗︎')}</PublicationLink>}
    </div>
  </article>;
}

export default function ProjectsApp() {
  const {t,zh}=useLanguage();
  useEffect(()=>{document.title=zh?'项目 — Xin Shu':'Projects — Xin Shu';},[zh]);
  return <main className="photography">
    <SiteHeader/>
    <div className="album-heading">
      <div>
        <p className="eyebrow">{t('HUMAN–COMPUTER INTERACTION · MUSIC · AI','人机交互 · 音乐 · 人工智能')}</p>
        <h1>{t('Projects','项目')}</h1>
      </div>
      <p>{t('Research, prototypes & publications.','研究、原型与论文。')}</p>
    </div>
    <div className="project-list">{data.projects.map((p,i) =>
      <Project key={p.id} paper={p} first={i===0} zh={zh} t={t} />)}</div>
    <footer>© {new Date().getFullYear()} Xin Shu</footer>
  </main>;
}
