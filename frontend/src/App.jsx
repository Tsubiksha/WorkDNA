import React, { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import LoadingSpinner from "./components/LoadingSpinner";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminAnalytics = lazy(() => import("./pages/AdminAnalytics"));
const Departments = lazy(() => import("./pages/Departments"));
const EmployeeDashboard = lazy(() => import("./pages/EmployeeDashboard"));
const ManagerChat = lazy(() => import("./pages/ManagerChat"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const MyTasks = lazy(() => import("./pages/MyTasks"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Tasks = lazy(() => import("./pages/Tasks"));
const TaskBoard = lazy(() => import("./pages/TaskBoard"));
const TeamComparison = lazy(() => import("./pages/TeamComparison"));
const TeamDetails = lazy(() => import("./pages/TeamDetails"));
const Teams = lazy(() => import("./pages/Teams"));
const Users = lazy(() => import("./pages/Users"));

export default function App() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Navigate to="/login" replace />} />
        <Route element={<Layout />}>
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/manager" element={<ProtectedRoute roles={["manager"]}><ManagerDashboard /></ProtectedRoute>} />
          <Route path="/manager/chat" element={<ProtectedRoute roles={["manager"]}><ManagerChat /></ProtectedRoute>} />
          <Route path="/employee" element={<ProtectedRoute roles={["employee"]}><EmployeeDashboard /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute roles={["admin", "manager"]}><Users /></ProtectedRoute>} />
          <Route path="/departments" element={<ProtectedRoute roles={["admin"]}><Departments /></ProtectedRoute>} />
          <Route path="/teams" element={<ProtectedRoute roles={["admin", "manager", "employee"]}><Teams /></ProtectedRoute>} />
          <Route path="/teams/comparison" element={<ProtectedRoute roles={["admin", "manager"]}><TeamComparison /></ProtectedRoute>} />
          <Route path="/teams/:id" element={<ProtectedRoute roles={["admin", "manager", "employee"]}><TeamDetails /></ProtectedRoute>} />
          <Route path="/tasks" element={<ProtectedRoute roles={["admin", "manager"]}><Tasks /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute roles={["admin", "manager", "employee"]}><Notifications /></ProtectedRoute>} />
          <Route path="/my-tasks" element={<ProtectedRoute roles={["admin", "manager", "employee"]}><MyTasks /></ProtectedRoute>} />
          <Route path="/task-board" element={<ProtectedRoute roles={["employee"]}><TaskBoard /></ProtectedRoute>} />
          <Route path="/progress-updates" element={<ProtectedRoute roles={["employee"]}><MyTasks /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute roles={["admin", "manager"]}><AdminAnalytics /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}
