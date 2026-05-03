import axios from "axios";

export const apiLocal = axios.create({
    baseURL: "http://localhost:8000",
    withCredentials: true, // <--- AGREGA ESTO: Es el "permiso" para las cookies
});