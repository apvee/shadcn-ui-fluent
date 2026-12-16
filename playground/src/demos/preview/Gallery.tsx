import type { ComponentType } from "react";
import { SourceGroup, useExampleSource } from "@/source/SourceGroup";
import { ActivateAgentDialog } from "../local/cards/activate-agent-dialog";
import { AnalyticsCard } from "./cards/analytics-card";
import { AnomalyAlert } from "./cards/anomaly-alert";
import { BarChartCard } from "./cards/bar-chart-card";
import { BookAppointment } from "./cards/book-appointment";
import { CodespacesCard } from "./cards/codespaces-card";
import { ContributionsActivity } from "./cards/contributions-activity";
import { Contributors } from "./cards/contributors";
import { EnvironmentVariables } from "./cards/environment-variables";
import { FeedbackForm } from "./cards/feedback-form";
import { FileUpload } from "./cards/file-upload";
import { GithubProfile } from "./cards/github-profile";
import { InviteTeam } from "./cards/invite-team";
import { Invoice } from "./cards/invoice";
import { LiveWaveformCard } from "./cards/live-waveform";
import { NoTeamMembers } from "./cards/no-team-members";
import { NotFound } from "./cards/not-found";
import { ObservabilityCard } from "./cards/observability-card";
import { PieChartCard } from "./cards/pie-chart-card";
import { ReportBug } from "./cards/report-bug";
import { ShippingAddress } from "./cards/shipping-address";
import { Shortcuts } from "./cards/shortcuts";
import { SkeletonLoading } from "./cards/skeleton-loading";
import { SleepReport } from "./cards/sleep-report";
import { UIElements } from "./cards/ui-elements";
import { UsageCard } from "../local/cards/usage-card";
import { Visitors } from "./cards/visitors";
import { WeeklyFitnessSummary } from "./cards/weekly-fitness-summary";

const cards = [
  UIElements, FeedbackForm, BarChartCard, InviteTeam, ObservabilityCard,
  ShippingAddress, PieChartCard, BookAppointment, CodespacesCard, EnvironmentVariables,
  ActivateAgentDialog, Contributors, ReportBug, AnalyticsCard, UsageCard,
  FileUpload, Invoice, WeeklyFitnessSummary, AnomalyAlert, Shortcuts,
  SleepReport, GithubProfile, LiveWaveformCard, Visitors, ContributionsActivity,
  NoTeamMembers, SkeletonLoading, NotFound,
];

// Match by component identity. Production builds can minify component names.
const modules = import.meta.glob<Record<string, ComponentType>>(["./cards/*.tsx", "../local/cards/*.tsx"], { eager: true });
const items = cards.map(Card => {
  const path = Object.keys(modules).find(key => Object.values(modules[key]).includes(Card));
  if (!path) throw new Error("Missing Gallery source: " + Card.name);
  const file = path.startsWith("./") ? "preview/" + path.slice(2) : path.slice(3);
  const title = file.split("/").at(-1)!.replace(".tsx", "").replaceAll("-", " ");
  return { Card, file, title };
});

function GalleryItem({ Card, file, title }: typeof items[number]) {
  const { anchor, button, panel } = useExampleSource(title, file);
  return (
    <div {...anchor} className="playground-gallery-item">
      <div className="mb-1 flex justify-end">{button}</div>
      <Card />
      {panel}
    </div>
  );
}

export default function Gallery() {
  return (
    <SourceGroup>
      <div className="playground-gallery">
        {items.map(item => <GalleryItem key={item.file} {...item} />)}
      </div>
    </SourceGroup>
  );
}
