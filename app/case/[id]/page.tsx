import { getWorkspaceById } from "@/app/actions/workspace";
import { notFound } from "next/navigation";
import WorkspaceClient from "./workspace-client";
import { TopNav } from "@/components/top-nav";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function WorkspacePage({ params }: { params: { id: string } }) {
  const workspace = await getWorkspaceById(params.id);

  if (!workspace) {
    notFound();
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <TopNav
        right={
          <Link href="/" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background hover:bg-accent hover:text-accent-foreground h-9 px-3">
            <ArrowLeft className="mr-2 h-4 w-4" /> All Workspaces
          </Link>
        }
      />
      <div className="flex flex-1 overflow-hidden">
        <WorkspaceClient workspace={workspace} />
      </div>
    </div>
  );
}
