import Link from "next/link";

export default function OperationalUnavailable({ title, description, links = [] }: {
  title: string; description: string; links?: { href: string; label: string }[];
}) {
  return <section className="mx-auto w-full max-w-4xl rounded-2xl border border-white/20 bg-[#121214] p-6 text-white sm:p-10">
    <p className="mb-3 text-sm text-amber-300">Currently unavailable</p>
    <h1 className="mb-4 text-3xl font-semibold">{title}</h1>
    <p className="max-w-2xl leading-relaxed text-white/75">{description}</p>
    <div className="mt-6 flex flex-wrap gap-4">{links.map(link => <Link key={link.href} href={link.href} className="rounded-xl border border-white/30 px-4 py-3 hover:bg-white/10 focus-visible:outline-2">{link.label}</Link>)}</div>
  </section>;
}
