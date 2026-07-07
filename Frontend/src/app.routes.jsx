import { createBrowserRouter } from "react-router";
import Login from "./features/auth/pages/login";
import Register from "./features/auth/pages/register";
import Protected from "./features/auth/components/Protected";
import Home from "./features/interview/pages/home";
import Interview from "./features/interview/pages/interview";
import Landing from "./features/landing/pages/landing";
import MockInterview from "./features/interview/pages/mock-interview";
import HistoryDashboard from "./features/interview/pages/history";


export const router = createBrowserRouter([
    {
        path: "/",
        element: <Landing />
    },
    {
        path: "/login",
        element:<Login />
    },
    {
        path: "/register",
        element: <Register />
    },
    {
        path: "/app",
        element: <Protected><Home /></Protected>
    },
    {
        path:"/interview/:interviewId",
        element: <Protected><Interview /></Protected>
    },
    {
        path: "/dashboard",
        element: <Protected><HistoryDashboard /></Protected>
    },
    {
        path: "/mock-interview/:reportId",
        element: <Protected><MockInterview /></Protected>
    }
])