import type { SessionDeps } from "./SessionDeps";

/** Turns plan mode on or off, connecting the session's agent first if needed. */
export async function setSessionPlanningMode(deps: SessionDeps, sessionId: string, active: boolean): Promise<void> {
  const session = await deps.hydration.ensure(sessionId);
  if (!session) throw new Error("No session");
  const acp = await deps.agents.ensureSession(session);
  await acp.setPlanningMode(active);
  await deps.persistence.persist();
}
