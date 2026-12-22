import { DemoWorkspaceClient } from "@/components/DemoWorkspaceClient";

export const metadata = {
  title: "Interactive Live Demo · Ticked",
  description:
    "Try Ticked right in your browser — natural-language capture, multi-line notes, Focus Timer soundscapes, and My Day with zero sign-up required.",
};

export default function DemoPage() {
  return <DemoWorkspaceClient />;
}
