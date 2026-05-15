# 🚀 WorkDNA AI — Smart Task & Employee Management System

## 📌 Overview

WorkDNA AI is a modern full-stack workforce management platform designed to streamline employee collaboration, task management, team coordination, real-time communication, and organizational workflow monitoring.

The system provides role-based dashboards for Admins, Managers, and Employees while supporting real-time team communication using Socket.IO.

Unlike traditional task management systems, WorkDNA AI focuses on:

* Team collaboration
* Workflow tracking
* Employee management
* Task lifecycle monitoring
* Real-time communication
* Organizational hierarchy
* Role-based operations

The platform is designed with a scalable architecture using Flask APIs and React frontend.

---

# ✨ Key Features

## 🔐 Authentication & Security

* JWT Authentication
* Secure Login System
* Role-Based Access Control (RBAC)
* Protected Backend APIs
* Password Hashing using Werkzeug
* Session-based User Validation
* Secure Route Protection
* Role-based UI Access

---

# 👨‍💼 Admin Module

The Admin acts as the organization controller.

## Admin Features

### 👥 Employee Management

* Create Employees
* Create Managers
* Update User Details
* Delete Employee Accounts
* Delete Manager Accounts
* View Employee Directory
* Search Employees
* Manage User Status

### 🏢 Department Management

* Create Departments
* Update Departments
* Delete Departments
* Department Validation
* Prevent Delete if Employees Exist
* Department Manager Monitoring

### 📊 Admin Dashboard

The Admin Dashboard provides:

* Total Employees
* Total Managers
* Total Departments
* Total Teams
* Departments Need Manager Count
* Recent Organizational Activity
* Setup Alerts
* Organizational Status Overview

### 📈 Analytics Module

Admin Analytics includes:

* Department Distribution
* Role Distribution
* Manager Workload
* Team Overview
* Organization Task Summary

Analytics are designed with a compact SaaS dashboard UI.

---

# 👨‍💻 Manager Module

Managers are responsible for handling teams and monitoring workflow.

## Manager Features

### 👨‍👩‍👧‍👦 Team Management

Managers can:

* Create Teams
* Assign Team Leaders
* Add Team Members
* Remove Team Members
* Manage Existing Teams
* Search Employees Dynamically
* Monitor Team Status

### ✅ Task Management

Managers can:

* Create Tasks
* Assign Tasks
* Set Deadlines
* Set Priority Levels
* Monitor Progress
* Review Task Status
* Track Delayed Tasks
* Monitor Team Performance

### 📋 Manager Dashboard

The Manager Dashboard contains:

* Teams Managed
* Active Tasks
* Pending Reviews
* Delayed Tasks
* Team Members Count
* Tasks Due Today
* Priority Team Tasks
* Team Overview
* Recent Activity Feed
* Deadline Alerts

### 💬 Real-Time Communication

Managers can:

* Chat with Team Leaders
* Access Team Workspace
* Send Real-Time Messages
* Receive Notifications
* Track Task Updates

---

# 👩‍💻 Employee Module

Employees interact mainly with assigned tasks and collaboration tools.

## Employee Features

### 📝 Task Workflow

Employees can:

* View Assigned Tasks
* Update Task Status
* Update Task Progress
* Add Comments
* Track Deadlines
* View Board View
* View Task Progress

### 👥 Team Workspace

Employees can:

* View Team Members
* Participate in Team Discussions
* Collaborate in Team Workspace
* Access Shared Team Tasks

### 📌 Employee Dashboard

Employee Dashboard contains:

* Assigned Tasks
* Active Tasks Count
* Upcoming Deadlines
* Recent Activity
* Team Members
* Notifications

---

# 💬 Real-Time Chat System

The platform includes a real-time communication system powered by Flask-SocketIO.

## Chat Features

### 🔹 Direct Chat

* Manager ↔ Team Leader communication
* Real-time message delivery
* Instant updates without refresh

### 🔹 Team Chat

* Team workspace messaging
* Shared team communication
* Team-based chat rooms

## Socket.IO Features

* Real-Time Messaging
* Room-based Communication
* Instant Notification Delivery
* Live UI Updates
* Active User Communication

---

# 🔔 Notification System

The notification system supports:

* Task Assignment Notifications
* Task Progress Updates
* Review Alerts
* Team Activity Updates
* Chat Notifications
* Deadline Alerts

Notifications support:

* Mark as Read
* Real-Time Updates
* Role-Based Notifications

---

# 📂 Project Architecture

```text
React Frontend
       ↓
Axios API Requests
       ↓
Flask Backend APIs
       ↓
SQLAlchemy ORM
       ↓
SQLite Database
```

## Real-Time Architecture

```text
Frontend React Client
        ↕
Flask-SocketIO Server
```

---

# 🛠️ Tech Stack

## Frontend

* React.js
* React Router
* Axios
* Tailwind CSS / Custom CSS
* Recharts
* Socket.IO Client

## Backend

* Flask
* Flask-SocketIO
* Flask-JWT-Extended
* Flask-CORS
* SQLAlchemy
* Werkzeug

## Database

* SQLite

## Authentication

* JWT Authentication
* Role-Based Access Control

## Real-Time Communication

* Socket.IO

---

# 🧠 Why Flask?

Flask was chosen because:

* Lightweight architecture
* Easy REST API development
* Fast backend implementation
* Easy integration with React
* Python ecosystem support
* Flexible structure
* Real-time support with Socket.IO
* Suitable for AI/analytics integration

Flask helped rapidly develop:

* Authentication APIs
* Team APIs
* Task APIs
* Notification APIs
* Chat APIs
* Dashboard APIs

---

# 🧩 Database Design

## Main Tables

```text
users
roles
departments
teams
team_members
tasks
notifications
messages
```

## Relationships

* One Manager → Multiple Employees
* One Team → Multiple Members
* One Team → One Team Leader
* One Employee → Multiple Tasks
* One Manager → Multiple Teams

---

# 📊 Task Workflow

## Task Status Flow

```text
To Do → In Progress → Review → Completed
```

## Progress Tracking

* 0–100% Progress
* Dynamic Progress Updates
* Deadline Tracking
* Review Tracking

---

# 🔐 RBAC (Role-Based Access Control)

The system uses RBAC to protect features.

## Admin Access

* Employee Management
* Department Management
* Analytics
* Organization Monitoring

## Manager Access

* Team Management
* Task Assignment
* Team Monitoring
* Team Chat

## Employee Access

* Assigned Tasks
* Team Workspace
* Progress Updates
* Notifications

---

# 📦 Installation Guide

## 1️⃣ Clone Repository

```bash
git clone https://github.com/Tsubiksha/WorkDNA.git
```

---

# ⚙️ Backend Setup

```bash
cd backend
```

## Create Virtual Environment

```bash
python -m venv venv
```

## Activate Environment

### Windows

```bash
venv\Scripts\activate
```

## Install Dependencies

```bash
pip install -r requirements.txt
```

## Run Backend

```bash
python app.py
```

Backend runs on:

```text
http://localhost:8080
```

---

# 💻 Frontend Setup

```bash
cd frontend
```

## Install Packages

```bash
npm install
```

## Run Frontend

```bash
npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

---

# 🔑 Demo Credentials

## 👨‍💼 Admin

```text
Email: admin@workdna.ai
Password: admin123
```

## 👨‍💻 Manager

```text
Email: manager@workdna.ai
Password: manager123
```

## 👩‍💻 Employee

```text
Email: nisha@workdna.ai
Password: employee123
```

---

# 📷 Core Modules

## Modules Included

* Authentication System
* Admin Dashboard
* Manager Dashboard
* Employee Dashboard
* Team Management
* Task Management
* Team Workspace
* Notifications
* Real-Time Chat
* Analytics
* Profile Management

---

# 🚀 Future Enhancements

Future improvements planned:

* PostgreSQL Integration
* AI Task Recommendation
* Smart Productivity Insights
* Attendance Tracking
* Calendar Integration
* File Sharing
* Voice Notifications
* Mobile Application
* Advanced Reporting
* Cloud Deployment

---

# 🎯 Learning Outcomes

This project helped in learning:

* Full Stack Development
* REST API Development
* React + Flask Integration
* JWT Authentication
* Role-Based Access Control
* Real-Time Communication
* Database Design
* State Management
* Team Collaboration Workflow
* Modern SaaS Dashboard Design

---

# 📌 Project Highlights

✅ Full Stack Application

✅ Role-Based Dashboards

✅ Real-Time Chat System

✅ Team Management

✅ Task Workflow Tracking

✅ Socket.IO Integration

✅ JWT Authentication

✅ SQLite Database Integration

✅ Responsive SaaS UI

✅ Organizational Workflow System

---

# 📜 License

This project is developed for educational and learning purposes.

---

# 👩‍💻 Developed By

## Subiksha T

B.E Artificial Intelligence & Data Science

Python | AI | Full Stack Development | Flask | React
