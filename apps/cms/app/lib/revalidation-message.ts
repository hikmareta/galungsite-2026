export function publicSaveFeedback(data: unknown, successMessage: string) {
  // Persisting CMS data is the completed user action. Cache invalidation runs
  // independently and must never turn a successful save into a warning state.
  void data;
  return successMessage;
}
