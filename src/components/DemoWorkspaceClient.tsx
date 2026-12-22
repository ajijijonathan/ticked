"use client";

import React, { useMemo } from "react";
import { createInitialDemoLists, DEMO_USER } from "@/lib/demo-data";
import { WorkspaceApp } from "./WorkspaceApp";

export function DemoWorkspaceClient() {
  const initialLists = useMemo(() => createInitialDemoLists(), []);

  return (
    <WorkspaceApp user={DEMO_USER} initialLists={initialLists} demoMode />
  );
}
