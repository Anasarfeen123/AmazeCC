"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { useAtomValue } from "jotai";
import { unifiedIdentityAtom } from "@/store";
import type { UnifiedUserIdentity } from "@/types";
import { DashboardRoute } from "./DashboardNavigator";
import { PageSkeleton } from "../shared/primitives/PageSkeleton";
import type BusFinderComponent from "../dayscholar/BusFinder";

type BusFinderProps = ComponentProps<typeof BusFinderComponent>;

const routeLoading = (label: string) => {
  const LoadingRoute = () => <PageSkeleton label={`Loading ${label}`} tiles={0} rows={6} />;
  LoadingRoute.displayName = `Loading ${label}`;
  return LoadingRoute;
};

const CabShareTab = dynamic(() => import("../hostel/CabShare/CabShareTab"), {
  loading: routeLoading("cab share"),
});
const BusFinder = dynamic(() => import("../dayscholar/BusFinder"), { loading: routeLoading("bus schedule") });
const ClubHubTab = dynamic(() => import("../clubs/ClubHubTab"), { loading: routeLoading("clubs") });
const CommunityFeed = dynamic(() => import("../clubs/CommunityFeed"), { loading: routeLoading("community") });
const FreeClassroomsTab = dynamic(() => import("../exams/FreeClassroomsTab"), {
  loading: routeLoading("free classrooms"),
});
const FacultyScheduleTab = dynamic(() => import("../exams/FacultyScheduleTab"), {
  loading: routeLoading("faculty schedule"),
});
const AboutTab = dynamic(() => import("../AboutTab"), { loading: routeLoading("about") });
const FeedbackReportPage = dynamic(() => import("../feedback/FeedbackReportPage"), {
  loading: routeLoading("feedback"),
});

interface DashboardUtilityRoutesProps {
  onSystemBack: () => void;
  /** Reload action for the semester pickers below; forces a full sync on switch. */
  handleReloadRequest?: (semesterId?: string, modeId?: string) => Promise<void>;
  dayscholarBuses: BusFinderProps["buses"];
  transportBuses: BusFinderProps["buses"];
  transportData: BusFinderProps["transportData"];
  transportLoading: boolean;
  refreshTransportBuses: BusFinderProps["onRefresh"];
  transportBusesLoading: boolean;
  IDs: any;
}

/** Lazy route roots for campus, transport, payment, and secondary pages. */
export default function DashboardUtilityRoutes({
  onSystemBack,
  handleReloadRequest,
  dayscholarBuses,
  transportBuses,
  transportData,
  transportLoading,
  refreshTransportBuses,
  transportBusesLoading,
  IDs,
}: DashboardUtilityRoutesProps) {
  const unifiedIdentity: UnifiedUserIdentity = useAtomValue(unifiedIdentityAtom);
  const resolvedIDs = IDs?.VtopUsername ? IDs : { ...IDs, VtopUsername: unifiedIdentity.regNumber };

  const busProps = {
    transportData,
    transportLoading,
    onRefresh: refreshTransportBuses,
    refreshing: transportBusesLoading,
    onBack: onSystemBack,
  };

  return (
    <>
      <DashboardRoute route="cabshare">
        <CabShareTab onBack={onSystemBack} />
      </DashboardRoute>
      {/* BusFinder owns page chrome; refresh remains in the app shell action slot. */}
      <DashboardRoute route="dayscholar">
        <BusFinder {...busProps} buses={dayscholarBuses} />
      </DashboardRoute>
      <DashboardRoute route="transport">
        <BusFinder {...busProps} buses={transportBuses} />
      </DashboardRoute>
      <DashboardRoute route="clubs">
        <ClubHubTab IDs={resolvedIDs} onBack={onSystemBack} />
      </DashboardRoute>
      <DashboardRoute route="community">
        <CommunityFeed IDs={resolvedIDs} onBack={onSystemBack} />
      </DashboardRoute>
      <DashboardRoute route="free-class">
        <FreeClassroomsTab onBack={onSystemBack} handleReloadRequest={handleReloadRequest} />
      </DashboardRoute>
      <DashboardRoute route="faculty-schedule">
        <FacultyScheduleTab onBack={onSystemBack} handleReloadRequest={handleReloadRequest} />
      </DashboardRoute>
      <DashboardRoute route="about">
        <AboutTab onBack={onSystemBack} />
      </DashboardRoute>
      <DashboardRoute route="feedback">
        <FeedbackReportPage onBack={onSystemBack} />
      </DashboardRoute>
    </>
  );
}
