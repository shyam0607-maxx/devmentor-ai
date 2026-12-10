import Link from 'next/link';
import { Header } from '@/components/Site';
import { TECHNOLOGIES } from '@/lib/catalog';

export default function FSLearningPage() {
  return (
    <>
      <Header />
      <main className="shell py-14">
        <h1 className="display mb-4">Full stack</h1>
        <p className="lede mb-12">Five technologies, five modules each. Every module has an animated concept map, notes, code and interview questions.</p>
        {TECHNOLOGIES.map((tech) => (
          <section key={tech.id} className="grid gap-x-12 gap-y-4 border-t border-rule py-10 md:grid-cols-[18rem_1fr]">
            <div>
              <h2 className="title"><Link href={`/fs-learning/${tech.id}`} className="hover:text-brass">{tech.name}</Link></h2>
              <p className="mt-2 text-mist">{tech.description}</p>
            </div>
            <ol>
              {tech.modules.map((m) => (
                <li key={m.id}>
                  <Link href={`/fs-learning/${tech.id}/${m.id}`} className="row !py-3"><span>{m.name}</span><span className="text-sm text-mist">Module {m.id}</span></Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </main>
    </>
  );
}
