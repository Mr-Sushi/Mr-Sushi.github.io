import './styles/PublicationDetails.css';

function Award({label}) {
  return <span className="project-award" role="img" aria-label={label} title={label} tabIndex={0}>
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2v1a5 5 0 0 0 5 5M18 5h4v1a5 5 0 0 1-5 5M12 15v4m-4 2h8m-6-2h4"/>
    </svg>
  </span>;
}

export default function PublicationDetails({paper,zh=false}) {
  const [byline,venue] = paper.description.split('\n\n');
  const authors = byline.split(/,\s*/);
  return <>
    <p className="project-authors">{authors.map((name,i) =>
      <span key={name}>{i > 0 && ', '}{name === 'Xin Shu'
        ? <strong>{name}{name === paper.correspondingAuthor && <sup aria-label={zh ? '通讯作者' : 'Corresponding author'}>*</sup>}</strong>
        : name}</span>)}</p>
    {zh && <p className="project-summary">{paper.summaryZh}</p>}
    <p className="project-meta">{zh && paper.venueZh ? paper.venueZh : venue}{' '}
      <span className="publication-labels">
        <span className="venue-badge">{paper.venueCode} {paper.date}</span>
        {paper.award && <Award label={zh ? '最佳论文奖' : paper.award} />}
      </span>
    </p>
  </>;
}
