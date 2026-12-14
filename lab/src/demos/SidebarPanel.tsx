import { useEffect, useState } from "react"
import { CheckCircle2Icon } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { useSidebar } from "@/components/ui/sidebar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

const tasks = [
  ["Define the scope", "Anna Rossi", "AR"],
  ["Review the first draft", "Luca Conti", "LC"],
  ["Add examples", "Sofia Costa", "SC"],
  ["Check accessibility", "Anna Rossi", "AR"],
  ["Collect feedback", "Luca Conti", "LC"],
  ["Publish the update", "Sofia Costa", "SC"],
]

export function SidebarPanel({ title }: { title: string }) {
  const { setOpenMobile } = useSidebar()
  useEffect(() => setOpenMobile(false), [title, setOpenMobile])
  const [done, setDone] = useState([true, true, false, false, false, false])
  const [pending, setPending] = useState(false)
  const count = done.filter(Boolean).length
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 p-3 sm:p-7">
      <div className="space-y-3">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <div className="flex flex-wrap items-center justify-between gap-1 text-sm text-muted-foreground">
          <span>Review progress</span>
          <span>{count} of {tasks.length} complete</span>
        </div>
        <Progress aria-label="Review progress" value={100 * count / tasks.length} />
      </div>
      <Tabs value={pending ? "pending" : "all"} onValueChange={value => setPending(value === "pending")}>
        <TabsList variant="line" className="max-w-full" aria-label="Filter tasks">
          <TabsTrigger value="all">All tasks</TabsTrigger>
          <TabsTrigger value="pending">Open ({tasks.length - count})</TabsTrigger>
        </TabsList>
      </Tabs>
      <ul className="divide-y border-y">
        {tasks.map(([task, person, initials], index) => pending && done[index] ? null : (
          <li key={task} className="flex items-center justify-between gap-3 py-3 text-sm">
            <label className="flex min-w-0 items-center gap-3">
              <Checkbox checked={done[index]} onCheckedChange={checked =>
                setDone(current => current.map((value, i) => i === index ? checked : value))
              } />
              <span className={done[index] ? "text-muted-foreground line-through" : ""}>{task}</span>
            </label>
            <span className="hidden shrink-0 items-center gap-2 text-xs text-muted-foreground min-[430px]:flex">
              <Avatar size="sm"><AvatarFallback>{initials}</AvatarFallback></Avatar>
              <span className="max-sm:sr-only">{person}</span>
            </span>
          </li>
        ))}
      </ul>
      {pending && count === tasks.length && (
        <p className="flex items-center gap-2 text-sm"><CheckCircle2Icon className="size-4" /> All tasks complete</p>
      )}
    </div>
  )
}
