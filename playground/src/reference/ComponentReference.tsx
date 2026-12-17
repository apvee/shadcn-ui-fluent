import { Fragment, useEffect, useState } from "react";
import { SearchIcon } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ReferenceSkeleton } from "../LoadingSkeletons";
import { notes } from "./sources";
import { extensions } from "./fluent";

type Prop = {
  name: string;
  type: string;
  description: string;
  source: string;
  required?: "Required" | "Conditional";
  deprecated?: boolean;
  default?: string;
};
type Part = { name: string; props: Prop[]; group?: string; note?: string };
type Reference = {
  revision: string;
  versions: { pkg: string; version: string }[];
  parts: Part[];
};

const notices = new URL("../../.cache/reference/v1/notices.txt", import.meta.url).href;
const files = import.meta.glob("../../.cache/reference/v1/*.json", { import: "default" });

async function read<T>(name: string) {
  return await files["../../.cache/reference/v1/" + name + ".json"]() as T;
}

async function load(name: string) {
  const page = await read<Reference>(name);
  const keys = new Set(page.parts.flatMap(part => part.group ? [part.group] : []));
  const groups = new Map(await Promise.all([...keys].map(async key => [key, await read<Prop[]>(key)] as const)));
  return { ...page, parts: page.parts.map(part => ({ ...part, native: groups.get(part.group ?? "") ?? [] })) };
}

function Properties({ rows }: { rows: Prop[] }) {
  return (
    <dl className="divide-y border-t text-sm [overflow-wrap:anywhere]">
      {rows.map(prop => (
        <div key={prop.name} className="grid items-start gap-2 py-4 lg:grid-cols-[1fr_1.5fr_2fr] lg:gap-6">
          <dt className="flex flex-wrap items-center gap-2">
            <code className="font-semibold">{prop.name}</code>
            {prop.required && <Badge variant="outline">{prop.required}</Badge>}
            {prop.deprecated && <Badge variant="secondary">Deprecated</Badge>}
          </dt>
          <dd className="grid min-w-0 gap-1">
            <code className="text-xs leading-5">{prop.type}</code>
            {prop.default != null && <span className="text-xs text-muted-foreground">Default <code>{prop.default}</code></span>}
          </dd>
          <dd className="space-y-1">
            <p>{prop.description}</p>
            <p className="text-xs text-muted-foreground">{prop.source}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function FluentExtensions({ name }: { name: string }) {
  const entries = extensions[name];
  if (!entries) return null;
  return (
    <section className="my-6 space-y-4">
      <h3 className="text-xl font-semibold">Fluent extensions</h3>
      <p className="text-sm text-muted-foreground">Place <code>fluent</code> on an ancestor. Choose at most one class per option.</p>
      {entries.map(entry => (
        <div key={entry.target + (entry.kind === "class" ? entry.axis : entry.attribute)} className="space-y-2 py-2 text-sm [overflow-wrap:anywhere]">
          <h4 className="font-semibold">{entry.target} · {entry.kind === "class" ? entry.axis + " classes" : <code>{entry.attribute}</code>}</h4>
          <div className="flex flex-wrap gap-2">
            {entry.values.map(value => <Badge key={value} variant="secondary" className="max-w-full whitespace-normal">{value}</Badge>)}
          </div>
          <p>{entry.description}</p>
          <pre className="rounded-lg bg-muted p-3 text-xs leading-5 whitespace-pre-wrap"><code>{entry.example}</code></pre>
        </div>
      ))}
    </section>
  );
}

function PropertyTrigger({ label, count, className = "" }: { label: string; count: number; className?: string }) {
  return (
    <AccordionTrigger className={`items-center gap-3 hover:no-underline ${className}`}>
      <span className="min-w-0 flex-1 text-start">
        {label.split(/(?<=[a-z])(?=[A-Z])/).map((word, index) => (
          <Fragment key={index}>{index > 0 && <wbr />}{word}</Fragment>
        ))}
      </span>
      <Badge variant="secondary" className="tabular-nums">{count} {count === 1 ? "prop" : "props"}</Badge>
    </AccordionTrigger>
  );
}

function ReferenceBody({ name, data }: { name: string; data: Awaited<ReturnType<typeof load>> }) {
  const [query, setQuery] = useState("");
  const filter = query.trim().toLowerCase();
  const match = (prop: Prop) => prop.name.toLowerCase().includes(filter);
  const parts = data.parts.map(part => ({
    name: part.name, note: part.note, props: part.props.filter(match), native: part.native.filter(match),
  })).filter(part => part.props.length + part.native.length);
  const count = parts.reduce((total, part) => total + part.props.length + part.native.length, 0);

  // A single letter can match thousands of inherited event handlers.
  const expanded = filter ? (count <= 100 ? parts.map(part => part.name) : []) : [data.parts[0].name];

  return (
    <>
      <FluentExtensions name={name} />
      {notes[name] && <p className="mt-3 max-w-prose text-sm">{notes[name]}</p>}
      <p className="mt-2 text-sm text-muted-foreground">
        Defaults are shown when declared. Conditional props are required for specific variants.
      </p>
      <div className="my-5 flex flex-wrap items-center gap-3">
        <InputGroup className="max-w-sm">
          <InputGroupAddon><SearchIcon /></InputGroupAddon>
          <InputGroupInput type="search" aria-label="Search props" placeholder="Search props across all parts"
            value={query} onChange={event => setQuery(event.currentTarget.value)} />
        </InputGroup>
        <span role="status" className={data.parts.length === 1 && count ? "sr-only" : "text-sm text-muted-foreground"}>
          {count ? `${count} ${count === 1 ? "property" : "properties"} across ${parts.length} ${parts.length === 1 ? "part" : "parts"}` : "No matching props."}
        </span>
      </div>
      <Accordion key={filter} multiple defaultValue={expanded}>
        {parts.map(part => (
          <AccordionItem key={part.name} value={part.name}>
            <PropertyTrigger label={part.name} count={part.props.length + part.native.length} className="py-4 text-base" />
            <AccordionContent>
              {part.note && <p className="mb-3 text-muted-foreground">{part.note}</p>}
              {part.props.length > 0 && <Properties rows={part.props} />}
              {part.native.length > 0 && (filter
                ? <Properties rows={part.native} />
                : <Accordion>
                    <AccordionItem>
                      <PropertyTrigger label="Shared attributes and events" count={part.native.length} />
                      <AccordionContent><Properties rows={part.native} /></AccordionContent>
                    </AccordionItem>
                  </Accordion>)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground [overflow-wrap:anywhere]">
        <a className="underline underline-offset-2" href={`https://github.com/shadcn-ui/ui/tree/${data.revision}/apps/v4`}>shadcn/ui · {data.revision.slice(0, 7)}</a>
        {data.versions.map(({ pkg, version }) => (
          <a className="underline underline-offset-2" key={pkg} href={`https://www.npmjs.com/package/${pkg}/v/${version}`}>{pkg} {version}</a>
        ))}
        <a className="underline underline-offset-2" href={notices}>Third-party notices</a>
      </p>
    </>
  );
}

export default function ComponentReference({ name }: { name: string }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof load>>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    load(name).then(value => {
      if (current) setData(value);
    }, () => {
      if (current) setFailed(true);
    });
    return () => { current = false; };
  }, [name]);

  if (failed) return <p role="alert">Could not load the reference. Reload the page to try again.</p>;
  return data ? <ReferenceBody name={name} data={data} /> : <ReferenceSkeleton />;
}
