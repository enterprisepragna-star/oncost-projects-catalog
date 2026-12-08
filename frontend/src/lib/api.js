import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
export const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

api.interceptors.request.use((cfg) => {
  const tok = localStorage.getItem("oncost_token");
  if (tok) cfg.headers.Authorization = `Bearer ${tok}`;
  return cfg;
});

export default api;

export const imageUrl = (filename) => {
  if (!filename) return null;
  if (filename.startsWith("http://") || filename.startsWith("https://") || filename.startsWith("data:")) {
    return filename;
  }
  const clean = filename.replace(/^\/?(api\/)?images\//, "");
  return `/images/${clean}`;
};

export const formatINR = (n) => {
  if (n === null || n === undefined || isNaN(n)) return "—";
  return `₹ ${Number(n).toLocaleString("en-IN")}`;
};

export const shareLink = (token) => `${window.location.origin}/q/${token}`;

export const fetchPdfBlob = async (path) => {
  try {
    const res = await api.get(path, { responseType: "blob" });
    return new Blob([res.data], { type: "application/pdf" });
  } catch (e) {
    let msg = "PDF request failed";
    try {
      if (e?.response?.data instanceof Blob) {
        const txt = await e.response.data.text();
        const parsed = JSON.parse(txt);
        if (parsed?.detail) msg = parsed.detail;
      } else if (typeof e?.response?.data?.detail === "string") {
        msg = e.response.data.detail;
      }
    } catch {}
    throw new Error(msg);
  }
};

export const downloadPdf = async (path, filename) => {
  const blob = await fetchPdfBlob(path);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "document.pdf";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};

export const printPdf = async (path) => {
  const blob = await fetchPdfBlob(path);
  const url = URL.createObjectURL(blob);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.src = url;
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 60000);
  };
  document.body.appendChild(iframe);
};
