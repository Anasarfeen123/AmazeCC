"use client";

import dynamic from "next/dynamic";
import { PageSkeleton } from "../shared/primitives/PageSkeleton";

const subpageLoading = (label: string) => {
  const LoadingSubpage = () => <PageSkeleton label={`Loading ${label}`} tiles={0} rows={4} />;
  LoadingSubpage.displayName = `Loading ${label}`;
  return LoadingSubpage;
};

const MessDisplay = dynamic(() => import("../hostel/MessDisplay"), { loading: subpageLoading("mess menu") });
const LaundryDisplay = dynamic(() => import("../hostel/LaundryDisplay"), { loading: subpageLoading("laundry") });

interface DashboardHostelFeatureProps {
  activeSubTab: string;
  hostelData: any;
  onFetchHostelDetails: () => Promise<void>;
}

/** The two hostel pages: the mess menu and laundry days. */
export default function DashboardHostelFeature({
  activeSubTab,
  hostelData,
  onFetchHostelDetails,
}: DashboardHostelFeatureProps) {
  return activeSubTab === "laundry" ? (
    <LaundryDisplay hostelData={hostelData} handleHostelDetailsFetch={onFetchHostelDetails} />
  ) : (
    <MessDisplay hostelData={hostelData} handleHostelDetailsFetch={onFetchHostelDetails} />
  );
}
