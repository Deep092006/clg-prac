// shared props for the design-style variants of home and drives
import { ApplicationSummary, DriveSummary, Offer } from "@/lib/types";
import { JourneyStage } from "@/components/vibe";

export interface HomeViewProps {
  firstName: string;
  greeting: string;
  headline: string;
  seniorLine: string;
  heroCta: { label: string; href: string } | null;
  ready: boolean;
  totalDone: number;
  totalFields: number;
  neededDone: number;
  neededTotal: number;
  nextNeededLabel: string | null;
  stages: JourneyStage[];
  stats: { applied: number; inRounds: number; offers: number };
  pendingOffers: Offer[];
  // the accepted offer when placed, drives the paperwork next-move card
  acceptedOffer: Offer | null;
  roundApps: ApplicationSummary[];
  confirmedRounds: Set<string>;
  // rounds whose confirm post is still in flight (button stays disabled)
  pendingRounds?: Set<string>;
  onConfirm: (applicationId: string, roundId: string) => void;
  eligibleDrives: DriveSummary[];
  applications: ApplicationSummary[];
  // nearest published drive deadlines, company joined from the drives list
  upcomingDeadlines: { id: string; company: string; role: string; dateShort: string; timeLeft: string }[];
  prepare: { skill: string; company: string } | null;
  statusWords: Record<string, string>;
}

export interface DrivesViewProps {
  groups: {
    closingSoon: DriveSummary[];
    open: DriveSummary[];
    closed: DriveSummary[];
  };
  visibleCount: number;
  eligibleCount: number;
  filter: "all" | "eligible" | "closing";
  setFilter: (f: "all" | "eligible" | "closing") => void;
  search: string;
  setSearch: (s: string) => void;
}
