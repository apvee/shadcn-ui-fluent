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

export default function Gallery() {
  return (
    <div className="playground-gallery">
      {cards.map((Card) => <div className="playground-gallery-item" key={Card.name}><Card /></div>)}
    </div>
  );
}
