// company drives: who is hiring, how long you have, and how well you match
"use client";

import { useEffect, useMemo, useState } from "react";
import { get, apiError} from "@/lib/api";
import { DriveSummary } from "@/lib/types";
import { ErrorState, Loading } from "@/components/astryx-ui";
import { useDesignStyle } from "@/components/style-context";
import { DrivesViewProps } from "@/components/styles/types";
import { DrivesFresh } from "@/components/styles/drives-fresh";
import { DrivesEditorial } from "@/components/styles/drives-editorial";
import { DrivesConsole } from "@/components/styles/drives-console";
import { DrivesNotebook } from "@/components/styles/drives-notebook";
import { DrivesBento } from "@/components/styles/drives-bento";
import { DrivesKinetic } from "@/components/styles/drives-kinetic";
import { DrivesBrutal } from "@/components/styles/drives-brutal";
import { DrivesGlass } from "@/components/styles/drives-glass";
import { DrivesSwiss } from "@/components/styles/drives-swiss";
import { DrivesClay } from "@/components/styles/drives-clay";
import { DrivesAurora } from "@/components/styles/drives-aurora";
import { DrivesY2k } from "@/components/styles/drives-y2k";
import { DrivesRiso } from "@/components/styles/drives-riso";
import { DrivesBanker } from "@/components/styles/drives-banker";
import { DrivesPrecision } from "@/components/styles/drives-precision";
import { DrivesAtelier } from "@/components/styles/drives-atelier";
import { DrivesLuxe } from "@/components/styles/drives-luxe";
import { DrivesPop } from "@/components/styles/drives-pop";

// "3 days left" -> rough hours, so we can group drives and warn early
function hoursLeft(timeLeft: string) {
  const match = timeLeft.match(/(\d+)\s+(minutes|hours|days) left/);
  if (!match) return null;

  const count = Number(match[1]);
  if (match[2] === "minutes") return count / 60;
  if (match[2] === "hours") return count;
  return count * 24;
}

function isClosed(drive: DriveSummary) {
  return drive.status === "CLOSED" || drive.time_left === "Deadline passed";
}

export default function StudentDrives() {
  const style = useDesignStyle();
  const [drives, setDrives] = useState<DriveSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "eligible" | "closing">("all");
  const [search, setSearch] = useState("");

  function load() {
    setLoadError(null);
    get<DriveSummary[]>("/student/drives")
      .then(setDrives)
      .catch((err) => setLoadError(apiError(err)));
  }

  useEffect(load, []);

  const visible = useMemo(() => {
    if (!drives) return [];
    let list = drives;

    if (filter === "eligible") {
      list = list.filter((d) => d.eligible);
    }
    if (filter === "closing") {
      list = list.filter((d) => d.time_left !== "Deadline passed");
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.company.name.toLowerCase().includes(q) ||
          d.role_title.toLowerCase().includes(q),
      );
    }
    return list;
  }, [drives, filter, search]);

  // closing soon first, then open, closed at the bottom
  const groups = useMemo(() => {
    const closingSoon: DriveSummary[] = [];
    const open: DriveSummary[] = [];
    const closed: DriveSummary[] = [];

    for (const drive of visible) {
      if (isClosed(drive)) {
        closed.push(drive);
        continue;
      }
      const hours = hoursLeft(drive.time_left);
      if (hours !== null && hours <= 72) closingSoon.push(drive);
      else open.push(drive);
    }
    return { closingSoon, open, closed };
  }, [visible]);

  if (loadError) {
    return (
      <ErrorState
        detail={loadError}
        title="We couldn't load company drives"
        message="This is on us, not you — your applications are safe. Check your connection and try again."
        onRetry={load}
      />
    );
  }

  if (!drives) return <Loading />;

  const eligibleCount = drives.filter((d) => d.eligible && !isClosed(d)).length;

  const props: DrivesViewProps = {
    groups,
    visibleCount: visible.length,
    eligibleCount,
    filter,
    setFilter,
    search,
    setSearch,
  };

  if (style === "editorial") return <DrivesEditorial {...props} />;
  if (style === "console") return <DrivesConsole {...props} />;
  if (style === "notebook") return <DrivesNotebook {...props} />;
  if (style === "bento") return <DrivesBento {...props} />;
  if (style === "luxe") return <DrivesLuxe {...props} />;
  if (style === "pop") return <DrivesPop {...props} />;
  if (style === "kinetic") return <DrivesKinetic {...props} />;
  if (style === "brutal") return <DrivesBrutal {...props} />;
  if (style === "glass") return <DrivesGlass {...props} />;
  if (style === "swiss") return <DrivesSwiss {...props} />;
  if (style === "clay") return <DrivesClay {...props} />;
  if (style === "aurora") return <DrivesAurora {...props} />;
  if (style === "y2k") return <DrivesY2k {...props} />;
  if (style === "riso") return <DrivesRiso {...props} />;
  if (style === "banker") return <DrivesBanker {...props} />;
  if (style === "precision") return <DrivesPrecision {...props} />;
  if (style === "atelier") return <DrivesAtelier {...props} />;
  return <DrivesFresh {...props} />;
}
