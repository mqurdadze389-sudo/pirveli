import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Centered card used by every auth page. */
export function AuthCard({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="container-page flex justify-center py-12 sm:py-20">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle><h1 className="type-section">{title}</h1></CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>{children}</CardContent>
        {footer && (
          <CardFooter className="justify-center text-muted-foreground">{footer}</CardFooter>
        )}
      </Card>
    </div>
  );
}
