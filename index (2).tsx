import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { FlaskConical, PlusCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudyData } from "@/hooks/use-study-data";
import { buildAlerts, formatDateLabel, last7Minutes, subjectsOf, weakestSubject } from "@/lib/study";
import { SessionForm } from "@/components/study/SessionForm";
import { GoalCard } from "@/components/study/GoalCard";
import { AlertsPanel } from "@/components/study/AlertsPanel";
import { SubjectChart } from "@/components/study/SubjectChart";
import { WeakestCard } from "@/components/study/WeakestCard";
import { HistoryList } from "@/components/study/HistoryList";
import { StudyCoach } from "@/components/study/StudyCoach";

const searchSchema = z.object({
  subject: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  q: z.string().optional(),
});

// The home route ships no og:image, so serve-time hosting can inject the project's social preview.
export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "StudySprint — track study time and know what to revise" },
      { name: "description", content: "Log study sessions, hit your weekly goal and see which subject to revise next. No sign-up, saved in your browser." },
      { property: "og:title", content: "StudySprint — track study time and know what to revise" },
      { property: "og:description", content: "Log study sessions, hit your weekly goal and see which subject to revise next." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { data, today, addSession, updateSession, deleteSession, removeSamples, reloadSamples, setGoal } = useStudyData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const sessions = useMemo(() => data?.sessions ?? [], [data]);
  const subjects = useMemo(() => subjectsOf(sessions), [sessions]);
  const sampleCount = sessions.filter((s) => s.sample).length;

  if (!data || !today) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status">
        <p className="text-muted-foreground">Loading your study log…</p>
      </div>
    );
  }

  const alerts = buildAlerts(sessions, data.goalHours, today);

  return (
    <div className="min-h-screen">
      <header className="border-b bg-paper/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <p className="font-display text-3xl font-semibold tracking-tight">
              Study<span className="text-primary">Sprint</span>
            </p>
            <p className="text-sm text-muted-foreground">Small sessions, steady progress.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">Today · {formatDateLabel(today)}</p>
            <Button variant="outline" onClick={() => { reloadSamples(); toast.success("Fictional samples reloaded; your own sessions and goal are unchanged"); }}>
              <RotateCcw className="size-4" aria-hidden /> {sampleCount ? "Reset samples" : "Load samples"}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <h1 className="sr-only">StudySprint dashboard</h1>

        {sampleCount > 0 && (
          <div role="note" className="flex flex-col gap-3 rounded-xl border border-chart-3/25 bg-info-soft p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-sm">
              <FlaskConical className="mt-0.5 size-4 shrink-0 text-chart-3" aria-hidden />
              <span>
                <span className="font-semibold">Showing {sampleCount} sample sessions</span> with made-up data so you can
                explore. They're marked "Sample data" in your history.
              </span>
            </p>
            <Button
              variant="outline"
              className="h-10 shrink-0 bg-paper"
              onClick={() => {
                removeSamples();
                toast.success("Sample data removed");
              }}
            >
              Remove sample data
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <GoalCard minutes={last7Minutes(sessions, today)} goalHours={data.goalHours} today={today} onGoalChange={(h) => { setGoal(h); toast.success("Weekly goal updated"); }} />
            <AlertsPanel alerts={alerts} />
          </div>
          <section aria-labelledby="add-heading" className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6 lg:col-span-5 lg:self-start">
            <h2 id="add-heading" className="flex items-center gap-2 font-display text-xl font-semibold">
              <PlusCircle className="size-5 shrink-0 text-primary" aria-hidden /> Log a session
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">All fields are required.</p>
            <div className="mt-5">
              <SessionForm
                today={today}
                subjects={subjects}
                submitLabel="Add session"
                onSubmit={(v) => {
                  addSession(v);
                  toast.success(`Logged ${v.subject}`);
                }}
              />
            </div>
          </section>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SubjectChart sessions={sessions} today={today} />
          </div>
          <div className="lg:col-span-5">
            <WeakestCard result={weakestSubject(sessions)} />
          </div>
        </div>

        <HistoryList
          sessions={sessions}
          subjects={subjects}
          today={today}
          filters={search}
          onFiltersChange={(patch) =>
            navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true })
          }
          onClearFilters={() => navigate({ to: ".", search: {}, replace: true })}
          onUpdate={(id, v) => {
            updateSession(id, v);
            toast.success("Session updated");
          }}
          onDelete={(id) => {
            deleteSession(id);
            toast.success("Session deleted");
          }}
        />

        <StudyCoach sessions={sessions} goalHours={data.goalHours} today={today} />

        <footer className="pb-4 text-center text-xs text-muted-foreground">
          Your sessions are saved only in this browser. No account, no tracking.
        </footer>
      </main>
    </div>
  );
}
