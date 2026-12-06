"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { FiEdit2, FiPlus } from "react-icons/fi";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { EmojiPickerField } from "@/components/forms/emoji-picker-field";
import { useCreateBucketMutation, useUpdateBucketMutation } from "@/lib/api/buckets";
import { useFormDraft } from "@/hooks/use-form-draft";
import { draftKey } from "@/store/slices/draftsSlice";
import type { BucketSummary } from "@/constants/types/bucket.types";

export function bucketErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) {
    return err.message;
  }
  if (err && typeof err === "object" && "message" in err) {
    return String((err as { message?: unknown }).message ?? fallback);
  }
  return fallback;
}

type FormValues = {
  name: string;
  icon: string;
};

type BucketFormProps = {
  bucket?: BucketSummary | null;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function BucketForm({ bucket, onSuccess, onCancel }: BucketFormProps) {
  const [createBucket] = useCreateBucketMutation();
  const [updateBucket] = useUpdateBucketMutation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = Boolean(bucket);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isDirty },
  } = useForm<FormValues>({
    defaultValues: {
      name: bucket?.name ?? "",
      icon: bucket?.icon ?? "📁",
    },
  });

  const iconValue = watch("icon");
  const values = watch();
  const { clearDraft, saveNow } = useFormDraft<FormValues>(
    bucket?._id ? draftKey("bucket", bucket._id) : draftKey("bucket"),
    values,
    (draft) => reset(draft),
    { enabled: isDirty },
  );

  const onSubmit = async (values: FormValues) => {
    saveNow();
    setIsSubmitting(true);
    try {
      if (isEditing && bucket?._id) {
        await updateBucket({
          id: bucket._id,
          name: values.name.trim(),
          icon: values.icon || "📁",
        }).unwrap();
        toast.success("Bucket renamed");
      } else {
        await createBucket({
          name: values.name.trim(),
          icon: values.icon || "📁",
        }).unwrap();
        toast.success(`Bucket "${values.name.trim()}" created`);
      }
      clearDraft();
      onSuccess?.();
    } catch (err) {
      toast.error(
        bucketErrorMessage(err, isEditing ? "Failed to rename bucket" : "Failed to create bucket"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex gap-2">
        <EmojiPickerField value={iconValue} onChange={(emoji) => setValue("icon", emoji)} />
        <Input {...register("name")} placeholder="Weekend trip" autoFocus={!isEditing} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              clearDraft();
              onCancel();
            }}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Spinner className="mr-2" />
              {isEditing ? "Saving..." : "Creating..."}
            </>
          ) : isEditing ? (
            <>
              <FiEdit2 className="mr-1.5 h-4 w-4" />
              Save
            </>
          ) : (
            <>
              <FiPlus className="mr-1.5 h-4 w-4" />
              Create
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
