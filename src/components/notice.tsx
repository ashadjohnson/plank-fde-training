import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type NoticeProps = {
  title: string;
  message: string;
};

export function Notice({ title, message }: NoticeProps) {
  return (
    <div className="mx-auto max-w-3xl p-4">
      <Card role="status">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
