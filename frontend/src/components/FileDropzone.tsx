import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileSpreadsheet, Loader2 } from "lucide-react";
import clsx from "clsx";

interface FileDropzoneProps {
  onFile: (file: File) => void;
  accept?: string;
  label?: string;
  loading?: boolean;
}

export default function FileDropzone({ onFile, accept = ".xlsx,.xls", label = "Excel", loading }: FileDropzoneProps) {
  void accept;
  const onDrop = useCallback((files: File[]) => { if (files[0]) onFile(files[0]); }, [onFile]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"], "application/vnd.ms-excel": [".xls"] },
    multiple: false,
    disabled: loading,
  });

  return (
    <div
      {...getRootProps()}
      className={clsx(
        "border-2 border-dashed rounded-2xl p-6 text-center transition-colors",
        isDragActive ? "border-brand bg-brand-50" : "border-border bg-white hover:border-brand-300 hover:bg-brand-50/40",
        loading ? "opacity-60 cursor-wait" : "cursor-pointer"
      )}
    >
      <input {...getInputProps()} />
      <span
        className={clsx(
          "mx-auto mb-3 w-11 h-11 rounded-xl flex items-center justify-center",
          isDragActive ? "bg-brand text-white" : "bg-brand-50 text-brand-600"
        )}
      >
        {loading ? <Loader2 size={20} className="animate-spin" /> : isDragActive ? <FileSpreadsheet size={20} /> : <Upload size={20} />}
      </span>
      <p className="text-sm font-semibold text-ink">{loading ? "Procesando..." : `Subir ${label}`}</p>
      <p className="text-xs text-muted mt-1">{isDragActive ? "Soltá el archivo acá" : "Arrastrá el archivo o hacé clic para seleccionarlo (.xlsx, .xls)"}</p>
    </div>
  );
}
