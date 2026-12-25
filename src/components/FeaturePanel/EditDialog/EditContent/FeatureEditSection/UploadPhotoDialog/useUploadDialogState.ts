import React, { useEffect, useRef, useState } from 'react';
import { Feature } from '../../../../../../services/types';
import { useWikimediaCommonsAuthContext } from '../../../../../utils/WikimediaCommonsAuthContext';
import { suggestCommonsCategories } from '../../../../../../services/wikimedia/upload/category';
import {
  PreparedUpload,
  preparePhotoForUpload,
  uploadPhotoToCommons,
} from '../../../../../../services/wikimedia/upload/uploadPhoto';
import {
  DEFAULT_LICENSE,
  getDefaultDescription,
  LicenseId,
} from '../../../../../../services/wikimedia/upload/wikitext';
import { moveElementToIndex } from '../../../../Climbing/utils/array';
import { UploadProgressEvent } from '../../../../../../services/wikimedia/api';

export type Stage =
  | 'choose-file'
  | 'preparing'
  | 'review'
  | 'uploading'
  | 'success';

type Args = {
  open: boolean;
  feature: Feature | null;
  onUploaded: (fileTagValue: string) => void;
  initialFiles?: File[] | null;
};

export type ReviewPhoto = {
  /** Stable identity while the photo moves within the batch. */
  id: number;
  prepared: PreparedUpload;
  filenameStem: string;
  description: string;
  categories: string[];
  license: LicenseId;
};

const useResetOnClose = (open: boolean, reset: () => void) => {
  // `reset` is a fresh closure every render, so it must not be an effect
  // dependency — otherwise the effect re-runs on every commit and, because
  // resetForm sets state (e.g. a new [] for categories), loops forever
  // ("Maximum update depth exceeded"). Keep the latest reset in a ref and only
  // react to `open` actually changing.
  const resetRef = useRef(reset);
  resetRef.current = reset;
  useEffect(() => {
    if (!open) resetRef.current();
  }, [open]);
};

type FormState = {
  stage: Stage;
  setStage: (s: Stage) => void;
  stageRef: { current: Stage };
  batchItems: ReviewPhoto[];
  setBatchItems: (items: ReviewPhoto[]) => void;
  batchItemsRef: { current: ReviewPhoto[] };
  previewUrl: string | null;
  setPreviewUrl: (
    url: string | null | ((prev: string | null) => string | null),
  ) => void;
  currentIndex: number;
  setCurrentIndex: (index: number) => void;
  progress: UploadProgressEvent | null;
  setProgress: (v: UploadProgressEvent | null) => void;
  errorMessage: string | null;
  setErrorMessage: (v: string | null) => void;
  skippedFilesCount: number;
  setSkippedFilesCount: React.Dispatch<React.SetStateAction<number>>;
  skippedFilesMessage: string | null;
  setSkippedFilesMessage: (v: string | null) => void;
  successfulUploads: number;
  setSuccessfulUploads: (v: number) => void;
  successfulUploadsRef: { current: number };
  /**
   * Monotonic id of the active batch. Bumped when the form resets, so async
   * work (prepare/upload) started for an old batch can detect it has been
   * canceled and drop its results instead of writing them back into a reset or
   * unrelated dialog.
   */
  generationRef: { current: number };
  /** Groups of files (one per drop/selection) which are still being prepared. */
  pendingAdds: number;
  setPendingAdds: React.Dispatch<React.SetStateAction<number>>;
  /** Groups are prepared one after another, so they keep their order. */
  addQueueRef: { current: Promise<void> | null };
};

const useFormState = (): FormState => {
  const [stage, setStageState] = useState<Stage>('choose-file');
  const stageRef = useRef<Stage>('choose-file');
  const setStage = (next: Stage) => {
    stageRef.current = next;
    setStageState(next);
  };
  const [batchItemsState, setBatchItemsState] = useState<ReviewPhoto[]>([]);
  const batchItemsRef = useRef<ReviewPhoto[]>([]);
  const setBatchItems = (items: ReviewPhoto[]) => {
    batchItemsRef.current = items;
    setBatchItemsState(items);
  };
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState<UploadProgressEvent | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [skippedFilesCount, setSkippedFilesCount] = useState(0);
  const [skippedFilesMessage, setSkippedFilesMessage] = useState<string | null>(
    null,
  );
  const [successfulUploadsState, setSuccessfulUploadsState] = useState(0);
  const successfulUploadsRef = useRef(0);
  const setSuccessfulUploads = (value: number) => {
    successfulUploadsRef.current = value;
    setSuccessfulUploadsState(value);
  };
  const generationRef = useRef(0);
  const [pendingAdds, setPendingAdds] = useState(0);
  const addQueueRef = useRef<Promise<void> | null>(null);
  return {
    stage,
    setStage,
    stageRef,
    batchItems: batchItemsState,
    setBatchItems,
    batchItemsRef,
    previewUrl,
    setPreviewUrl: setPreviewUrl as FormState['setPreviewUrl'],
    currentIndex,
    setCurrentIndex,
    progress,
    setProgress,
    errorMessage,
    setErrorMessage,
    skippedFilesCount,
    setSkippedFilesCount,
    skippedFilesMessage,
    setSkippedFilesMessage,
    successfulUploads: successfulUploadsState,
    setSuccessfulUploads,
    successfulUploadsRef,
    generationRef,
    pendingAdds,
    setPendingAdds,
    addQueueRef,
  };
};

const resetForm = (form: FormState) => {
  // Invalidate any prepare/upload still awaiting for the batch being torn down.
  form.generationRef.current += 1;
  form.setStage('choose-file');
  form.setBatchItems([]);
  form.setPreviewUrl((url) => {
    if (url) URL.revokeObjectURL(url);
    return null;
  });
  form.setCurrentIndex(0);
  form.setProgress(null);
  form.setErrorMessage(null);
  form.setSkippedFilesCount(0);
  form.setSkippedFilesMessage(null);
  form.setSuccessfulUploads(0);
  form.setPendingAdds(0);
  form.addQueueRef.current = null;
};

let lastPhotoId = 0;

const showPreparing = (form: FormState) => {
  form.setStage('preparing');
  form.setErrorMessage(null);
  form.setSkippedFilesCount(0);
  form.setSkippedFilesMessage(null);
};

const appendPhotos = (form: FormState, photos: ReviewPhoto[]) => {
  form.setBatchItems([...form.batchItemsRef.current, ...photos]);

  // In review the user stays on the photo being edited, and a running upload
  // is not interrupted – performUpload() returns to review for the new photos.
  if (['preparing', 'success'].includes(form.stageRef.current)) {
    form.setCurrentIndex(form.successfulUploadsRef.current);
    form.setStage('review');
  }
};

const prepareFiles = async (
  files: File[],
  feature: Feature,
  form: FormState,
  generation: number,
) => {
  if (form.generationRef.current !== generation) return;
  if (form.batchItemsRef.current.length === 0) showPreparing(form);

  const suggestedCategoriesPromise = suggestCommonsCategories(feature);
  const photos: ReviewPhoto[] = [];
  let skippedFilesMessage: string | null = null;

  for (const rawFile of files) {
    try {
      const [prepared, suggestedCategories] = await Promise.all([
        preparePhotoForUpload(rawFile, feature),
        suggestedCategoriesPromise,
      ]);
      if (form.generationRef.current !== generation) return;
      lastPhotoId += 1;
      photos.push({
        id: lastPhotoId,
        prepared,
        filenameStem: prepared.filenameParts.stem,
        description: getDefaultDescription(feature),
        categories: [...suggestedCategories],
        license: DEFAULT_LICENSE,
      });
    } catch (e) {
      if (form.generationRef.current !== generation) return;
      skippedFilesMessage =
        e instanceof Error ? e.message : 'Failed to prepare file for upload';
    }
  }

  if (skippedFilesMessage !== null) {
    const skipped = files.length - photos.length;
    form.setSkippedFilesCount((count) => count + skipped);
    form.setSkippedFilesMessage(skippedFilesMessage);
  }

  if (photos.length > 0) {
    appendPhotos(form, photos);
  } else if (form.batchItemsRef.current.length === 0) {
    form.setErrorMessage(skippedFilesMessage);
    form.setStage('choose-file');
  }
};

/** Adds the files to the end of the batch; starts a new one if it is empty. */
const addFiles = (files: File[], feature: Feature, form: FormState) => {
  if (files.length === 0) return undefined;

  const generation = form.generationRef.current;
  if (form.batchItemsRef.current.length === 0) showPreparing(form);
  form.setPendingAdds((count) => count + 1);

  const prepare = () => prepareFiles(files, feature, form, generation);
  const previous = form.addQueueRef.current;
  const current = (previous ? previous.then(prepare) : prepare()).finally(
    () => {
      if (form.generationRef.current !== generation) return;
      form.setPendingAdds((count) => count - 1);
      if (form.addQueueRef.current === current) form.addQueueRef.current = null;
    },
  );
  form.addQueueRef.current = current;
  return current;
};

const movePhoto = (form: FormState, from: number, to: number) => {
  const items = form.batchItemsRef.current;
  const isMovable = (index: number) =>
    index >= form.successfulUploadsRef.current && index < items.length;
  if (form.stageRef.current !== 'review') return;
  if (from === to || !isMovable(from) || !isMovable(to)) return;

  const reordered = moveElementToIndex(items, from, to);
  form.setBatchItems(reordered);
  // keep showing the same photo
  form.setCurrentIndex(reordered.indexOf(items[form.currentIndex]));
};

const performUpload = async (
  form: FormState,
  feature: Feature,
  activeUser: { username: string; realname?: string },
  onUploaded: (fileTagValue: string) => void,
  generation: number,
) => {
  if (form.generationRef.current !== generation) return;
  const items = form.batchItemsRef.current;
  if (items.length === 0) return;

  // Resume where a previous attempt stopped, so retrying after a failure does
  // not re-upload the photos that already made it to Commons.
  const startIndex = Math.min(form.successfulUploadsRef.current, items.length);

  form.setStage('uploading');
  form.setCurrentIndex(startIndex);
  form.setProgress(null);
  form.setErrorMessage(null);

  let successfulUploads = startIndex;

  for (let index = startIndex; index < items.length; index += 1) {
    if (form.generationRef.current !== generation) return;
    form.setCurrentIndex(index);
    form.setProgress(null);

    const item = form.batchItemsRef.current[index];
    if (!item) return;

    try {
      const result = await uploadPhotoToCommons({
        prepared: item.prepared,
        filenameStem: item.filenameStem,
        feature,
        user: activeUser,
        description: item.description,
        categories: item.categories,
        license: item.license,
        onProgress: (progress) => {
          if (form.generationRef.current === generation) {
            form.setProgress(progress);
          }
        },
      });
      // The photo really did upload, so always record it into a slot.
      onUploaded(result.fileTagValue);
      successfulUploads += 1;
      // If the dialog was closed meanwhile, don't touch its state anymore.
      if (form.generationRef.current !== generation) return;
      form.setSuccessfulUploads(successfulUploads);
    } catch (e) {
      if (form.generationRef.current !== generation) return;
      form.setSuccessfulUploads(successfulUploads);
      form.setErrorMessage(
        e instanceof Error ? e.message : 'Upload to Wikimedia Commons failed',
      );
      form.setStage('review');
      return;
    }
  }

  if (form.generationRef.current !== generation) return;
  if (form.batchItemsRef.current.length > items.length) {
    // photos added during the upload still have to be reviewed
    form.setCurrentIndex(successfulUploads);
    form.setStage('review');
    return;
  }
  form.setStage('success');
};

export const useUploadDialogState = ({
  open,
  feature,
  onUploaded,
  initialFiles,
}: Args) => {
  const { user, handleLogin } = useWikimediaCommonsAuthContext();
  const lastConsumedInitialFiles = useRef<File[] | null>(null);
  const form = useFormState();
  const currentPhoto = form.batchItems[form.currentIndex] ?? null;
  const currentPhotoFile = currentPhoto?.prepared.file ?? null;
  const { setPreviewUrl } = form;
  const firstEditableIndex = Math.min(
    form.successfulUploads,
    Math.max(form.batchItems.length - 1, 0),
  );

  useResetOnClose(open, () => {
    resetForm(form);
    lastConsumedInitialFiles.current = null;
  });
  useEffect(
    () => () => {
      form.generationRef.current += 1;
    },
    [form.generationRef],
  );
  useEffect(() => {
    if (!currentPhotoFile) {
      setPreviewUrl((url) => {
        if (url) URL.revokeObjectURL(url);
        return null;
      });
      return;
    }
    const nextUrl = URL.createObjectURL(currentPhotoFile);
    setPreviewUrl((url) => {
      if (url) URL.revokeObjectURL(url);
      return nextUrl;
    });
    return () => {
      URL.revokeObjectURL(nextUrl);
    };
  }, [currentPhotoFile, setPreviewUrl]);

  const handleFilesChosen = (files: File[]) => {
    if (!feature) return undefined;
    return addFiles(files, feature, form);
  };

  useEffect(() => {
    if (!open || !initialFiles || initialFiles.length === 0 || !feature) return;
    if (lastConsumedInitialFiles.current === initialFiles) return;
    lastConsumedInitialFiles.current = initialFiles;
    void addFiles(initialFiles, feature, form);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialFiles, feature]);

  const updateCurrentPhoto = (
    updater: (current: ReviewPhoto) => ReviewPhoto,
  ) => {
    const current = form.batchItemsRef.current[form.currentIndex];
    if (!current) return;
    form.setBatchItems(
      form.batchItemsRef.current.map((item, index) =>
        index === form.currentIndex ? updater(current) : item,
      ),
    );
  };

  const handleUpload = async () => {
    if (!currentPhoto || !feature) return;
    const generation = form.generationRef.current;
    let activeUser = user;
    if (!activeUser) {
      try {
        activeUser = await handleLogin();
      } catch {
        return;
      }
    }
    if (!activeUser || form.generationRef.current !== generation) return;
    await performUpload(form, feature, activeUser, onUploaded, generation);
  };

  return {
    stage: form.stage,
    prepared: currentPhoto?.prepared ?? null,
    previewUrl: form.previewUrl,
    filenameStem: currentPhoto?.filenameStem ?? '',
    setFilenameStem: (filenameStem: string) =>
      updateCurrentPhoto((item) => ({ ...item, filenameStem })),
    description: currentPhoto?.description ?? '',
    setDescription: (description: string) =>
      updateCurrentPhoto((item) => ({ ...item, description })),
    categories: currentPhoto?.categories ?? [],
    setCategories: (categories: string[]) =>
      updateCurrentPhoto((item) => ({ ...item, categories })),
    license: currentPhoto?.license ?? DEFAULT_LICENSE,
    setLicense: (license: LicenseId) =>
      updateCurrentPhoto((item) => ({ ...item, license })),
    progress: form.progress,
    errorMessage: form.errorMessage,
    skippedFilesCount: form.skippedFilesCount,
    skippedFilesMessage: form.skippedFilesMessage,
    batchItems: form.batchItems,
    batchTotal: form.batchItems.length,
    isAddingPhotos: form.pendingAdds > 0,
    isBatchValid:
      form.batchItems.length > 0 &&
      form.batchItems.every((item) => item.filenameStem.trim().length > 0),
    successfulUploads: form.successfulUploads,
    batchPosition: currentPhoto ? form.currentIndex + 1 : 0,
    canGoPrevious: form.currentIndex > firstEditableIndex,
    canGoNext: form.currentIndex < form.batchItems.length - 1,
    handlePreviousPhoto: () => {
      if (form.currentIndex > firstEditableIndex) {
        form.setCurrentIndex(form.currentIndex - 1);
      }
    },
    handleNextPhoto: () => {
      if (form.currentIndex < form.batchItems.length - 1) {
        form.setCurrentIndex(form.currentIndex + 1);
      }
    },
    handleSelectPhoto: (index: number) => {
      if (index >= firstEditableIndex && index < form.batchItems.length) {
        form.setCurrentIndex(index);
      }
    },
    handleMovePhoto: (from: number, to: number) => movePhoto(form, from, to),
    handleFilesChosen,
    handleUpload,
  };
};
