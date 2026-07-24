# Core Beliefs

Last verified: 2026-07-24

1. Repository-visible knowledge beats hidden context. Durable decisions live beside the code.
2. Validate at boundaries. Do not build behavior on guessed request, backend, or AI response shapes.
3. Authorization is server behavior. UI visibility can improve usability but cannot grant access.
4. Prefer one clear data path per capability. Parallel legacy implementations are debt, not a
   pattern to copy.
5. Make failures legible. Errors should identify the failed boundary and the safe next action.
6. Enforce important rules mechanically. If a review comment repeats, promote it into a test,
   script, type, or CI check.
7. Plans are working artifacts. Keep decisions and progress in the repo for complex changes.
8. Verification follows risk. Browser behavior needs browser evidence; data and auth changes need
   negative-path tests.
