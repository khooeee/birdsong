/** Where a remote window's page keeps its own storage, apart from this computer's sessions. */
export function remotePartition(computerId: string): string {
  return `persist:remote-${computerId}`;
}
