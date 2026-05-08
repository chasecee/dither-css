type Getters = {
  getInput(id: string): HTMLInputElement;
  getSelect(id: string): HTMLSelectElement;
};

type ImageSource = {
  loadBuiltin: () => void;
  newSession: () => void;
};

export const createImageSource = (getters: Getters): ImageSource => {
  const imgs = ["img-raw", "img-gray", "img-rgb"].map((id) => {
    const el = document.getElementById(id);
    if (!(el instanceof HTMLImageElement)) {
      throw new Error(`Missing image element: ${id}`);
    }
    return el;
  });

  const src = getters.getSelect("src");
  const upload = getters.getInput("upload");
  const uploadCaption = document.getElementById("upload-caption");
  const uploadOpen = document.getElementById("upload-open");
  if (!(uploadCaption instanceof HTMLElement) || !(uploadOpen instanceof HTMLButtonElement)) {
    throw new Error("Upload controls missing");
  }

  let uploadObjectUrl: string | null = null;

  const setUploadCaption = () => {
    const file = upload.files?.[0];
    uploadCaption.textContent = file ? file.name : "built-in";
  };

  const applyImgSrc = (url: string) => {
    imgs.forEach((img) => {
      img.src = url;
    });
  };

  const loadBuiltin = () => {
    if (uploadObjectUrl) {
      URL.revokeObjectURL(uploadObjectUrl);
      uploadObjectUrl = null;
    }
    upload.value = "";
    setUploadCaption();
    applyImgSrc(src.value);
  };

  src.addEventListener("change", loadBuiltin);
  upload.addEventListener("change", () => {
    const file = upload.files?.[0];
    setUploadCaption();
    if (!file || !/^image\//.test(file.type)) {
      return;
    }
    if (uploadObjectUrl) {
      URL.revokeObjectURL(uploadObjectUrl);
    }
    uploadObjectUrl = URL.createObjectURL(file);
    applyImgSrc(uploadObjectUrl);
  });

  uploadOpen.addEventListener("click", () => upload.click());

  return {
    loadBuiltin,
    newSession: () => {
      if (uploadObjectUrl) {
        URL.revokeObjectURL(uploadObjectUrl);
        uploadObjectUrl = null;
      }
      upload.value = "";
      applyImgSrc(src.value);
      setUploadCaption();
    },
  };
};
