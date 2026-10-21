import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function NotificationsView(_props: { sentBy: string }) {
  return <OperationalUnavailable title="Notifications" description="Notification creation, delivery and delivery history are unavailable. No notification is sent from this screen." />;
}
