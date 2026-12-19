import toast from "react-hot-toast"

export const showToast = {
    success: (msg, options = {}) => toast.success(msg, options),
    error: (msg, options = {}) => toast.error(msg, options),
    loading: (msg, options = {}) => toast.loading(msg, options),
    dismiss: (id) => toast.dismiss(id),
}

export default toast

