import { useEffect, useState } from 'react';

// Newest IPM Careers YouTube video on a topic + a Subscribe button. Data comes from
// https://ipmcareer.com/api/latest-video (channel feed, cached hourly). Renders nothing if unavailable.
const SUB = 'https://www.youtube.com/@IPMCareers?sub_confirmation=1';

export default function YtWatchNext({ topic = 'ipmat', heading = 'Watch this next' }) {
  const [v, setV] = useState(null);
  useEffect(() => {
    let on = true;
    fetch(`https://ipmcareer.com/api/latest-video/?topic=${encodeURIComponent(topic)}`)
      .then((r) => r.json()).then((d) => { if (on && d && d.id) setV(d); }).catch(() => {});
    return () => { on = false; };
  }, [topic]);
  if (!v) return null;
  return (
    <div style={{ marginTop: 28, padding: 18, borderRadius: 16, border: '1px solid #1e2533', background: 'rgba(15,17,23,0.7)', textAlign: 'left' }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase', color: '#f9a01b', marginBottom: 10 }}>{heading}</div>
      <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer"
         style={{ display: 'flex', gap: 12, alignItems: 'center', color: '#e2e8f0', textDecoration: 'none', fontSize: 14, lineHeight: 1.4 }}>
        <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" width="128" height="72" loading="lazy"
             style={{ width: 128, height: 72, objectFit: 'cover', borderRadius: 10, flexShrink: 0, border: '1px solid rgba(249,160,27,.3)' }} />
        <span>{v.title}</span>
      </a>
      <a href={SUB} target="_blank" rel="noopener noreferrer"
         style={{ display: 'inline-block', marginTop: 14, padding: '10px 16px', borderRadius: 12, background: '#ff0000', color: '#fff', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
        ▶ Subscribe to @IPMCareers
      </a>
    </div>
  );
}
