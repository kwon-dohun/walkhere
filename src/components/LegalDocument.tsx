import type { LegalBlock, LegalDoc } from '@/lib/legal-content';

function Block({ block }: { block: LegalBlock }) {
  switch (block.type) {
    case 'p':
      return <p className="mt-3 text-sm leading-relaxed text-slate-700">{block.text}</p>;
    case 'ul':
      return (
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-500">
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} scope="col" className="px-4 py-2.5">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top text-slate-700">
              {block.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, index) => (
                    <td key={`${row[0]}-${index}`} className="px-4 py-3 leading-relaxed">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/** /about, /privacy 공통 본문 렌더러 (서버 컴포넌트) */
export default function LegalDocument({ doc }: { doc: LegalDoc }) {
  return (
    <>
      <p className="mt-3 text-base leading-relaxed text-slate-700">{doc.lead}</p>
      {doc.sections.map((section) => (
        <section key={section.id} aria-labelledby={`legal-${section.id}`} className="mt-8">
          <h2 id={`legal-${section.id}`} className="text-lg font-extrabold tracking-tight">
            {section.heading}
          </h2>
          {section.blocks.map((block, index) => (
            <Block key={`${section.id}-${index}`} block={block} />
          ))}
        </section>
      ))}
    </>
  );
}
