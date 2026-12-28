"use client";

import { useActionState } from "react";
import { Trash2Icon } from "lucide-react";
import { FormMessage } from "@/components/auth/form-parts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n/ka";
import { deleteRecordAction } from "@/lib/admin/actions";

/** Deletes a record after a confirmation. A refusal is explained inside the dialog. */
export function DeleteButton({ slug, id, name, iconOnly }: { slug: string; id: string; name: string; iconOnly?: boolean }) {
  const [state, action, pending] = useActionState(deleteRecordAction.bind(null, slug, id), {});
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          iconOnly ? (
            <Button variant="ghost" size="icon" aria-label={`${t.admin.delete}: ${name}`} title={t.admin.delete} />
          ) : (
            <Button variant="destructive" />
          )
        }
      >
        <Trash2Icon aria-hidden />
        {!iconOnly && t.admin.delete}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.admin.deleteTitle}</AlertDialogTitle>
          <AlertDialogDescription className="min-w-0 wrap-anywhere">{t.admin.deleteText(name)}</AlertDialogDescription>
        </AlertDialogHeader>
        <FormMessage error={state.error} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t.common.cancel}</AlertDialogCancel>
          <form action={action} className="grid">
            <AlertDialogAction type="submit" variant="destructive" disabled={pending}>
              {pending ? t.auth.submitting : t.admin.delete}
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
