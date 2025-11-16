import { useEffect, useMemo, useState } from "react"
import AgentInterface from "./components/AgentInterface"
import { BillingPanel } from "./components/billing/BillingPanel"
import { WorkspaceSwitcher } from "./components/workspaces/WorkspaceSwitcher"
import { WorkspaceProvisionForm } from "./components/workspaces/WorkspaceProvisionForm"
import { PlanLimitsPanel } from "./components/workspaces/PlanLimitsPanel"
import { useUserContext } from "./context/UserContext"
import { useWorkspaceContext } from "./context/WorkspaceContext"
import { LoginForm } from "./components/auth/LoginForm"
import { CreateFirstWorkspace } from "./components/onboarding/CreateFirstWorkspace"
import { InviteAcceptView } from "./components/onboarding/InviteAcceptView"
import { peekPendingInviteToken, consumePendingInviteToken } from "./lib/inviteStorage"
import { acceptInviteRequest } from "./lib/onboardingClient"

export default function App() {
  const { user, token, loading, needsWorkspaceSetup, markWorkspaceSetupComplete } = useUserContext()
  const { refreshWorkspaces } = useWorkspaceContext()
  const [processingPendingInvite, setProcessingPendingInvite] = useState(false)

  const path = useMemo(() => window.location.pathname, [])

  useEffect(() => {
    if (!user || !token || processingPendingInvite || path.startsWith("/invite/")) {
      return
    }
    const pendingToken = peekPendingInviteToken()
    if (!pendingToken) {
      return
    }
    setProcessingPendingInvite(true)
    acceptInviteRequest(token, pendingToken)
      .then(async () => {
        consumePendingInviteToken()
        markWorkspaceSetupComplete()
        await refreshWorkspaces()
      })
      .finally(() => setProcessingPendingInvite(false))
  }, [user, token, processingPendingInvite, refreshWorkspaces, markWorkspaceSetupComplete])

  if (path.startsWith("/invite/")) {
    return <InviteAcceptView />
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-cyan-400">
        Loading…
      </div>
    )
  }

  if (!user) {
    return <LoginForm />
  }

  if (needsWorkspaceSetup) {
    return <CreateFirstWorkspace />
  }

  return (
    <div className="min-h-screen bg-black text-cyan-400 font-mono">
        <div className="p-8">
          <h1 className="text-6xl font-bold mb-4 animate-pulse">
            Camarad Console
          </h1>
        <p className="text-2xl mb-8">
          Human in the Loop.<br/>
          Super Admin Protocol.<br/>
          You are Camarad.
        </p>
          <div className="space-y-4">
            <WorkspaceSwitcher />
            <WorkspaceProvisionForm />
            <PlanLimitsPanel />
          </div>
        <AgentInterface />
        <BillingPanel />
      </div>
    </div>
  )
}
