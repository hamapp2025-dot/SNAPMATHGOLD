import { Redirect } from 'expo-router';

/** The progress report now lives inside the single "My progress" screen. */
export default function ReportRedirect() {
  return <Redirect href="/progress" />;
}
