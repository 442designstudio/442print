// 약관 문서 그리기(서버에서 그려지는 단순 화면). 문구는 lib/legal.js 에 있습니다.
import Link from 'next/link';
import { LEGAL } from '@/lib/legal';

function Block({ b }) {
  if (b.t === 'ul') return <ul>{b.v.map((x, i) => <li key={i}>{x}</li>)}</ul>;
  if (b.t === 'table') {
    return (
      <div className="legal-tbl">
        <table>
          <thead><tr>{b.head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
          <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  return <p>{b.v}</p>;
}

export default function LegalDoc({ doc }) {
  return (
    <article className="page legal-doc">
      <Link href="/" className="back">← 홈으로</Link>
      <h1>{doc.title}</h1>
      <p className="sub">{doc.sub}</p>
      {doc.summary && (
        <div className="box" style={{ fontSize: 14 }}>
          <b>한눈에 보기</b>
          <ul style={{ margin: '8px 0 0' }}>{doc.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      )}
      {doc.sections.map((s, i) => (
        <section key={i}>
          <h2>{s.h}</h2>
          {s.body.map((b, j) => <Block key={j} b={b} />)}
        </section>
      ))}
      <p className="note" style={{ marginTop: 32 }}>시행일 {LEGAL.effective} · <Link href="/terms/" style={{ textDecoration: 'underline' }}>이용약관</Link> · <Link href="/refund/" style={{ textDecoration: 'underline' }}>환불·취소 규정</Link> · <Link href="/privacy/" style={{ textDecoration: 'underline' }}>개인정보처리방침</Link></p>
    </article>
  );
}
