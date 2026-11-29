Task Manager REST API
A simple Task Manager application built with Node.js and Express.js. It provides a REST API for creating, viewing, updating, and deleting tasks. Tasks are stored in memory, so no database is required.

The project also includes a basic web interface, input validation, pagination, filtering, sorting, and automated tests.
Features
- Create, read, update, and delete tasks (CRUD)
- Store tasks in memory
- Filter tasks by completion status
- Search tasks by title or description
- Sort and paginate task lists
- Validate task data and query parameters
- Handle common errors with clear responses
- Simple frontend served by Express
- Automated API tests using Node.js's built-in test runner
- Postman collection for testing the endpoints
Technologies Used
- Node.js
- Express.js
- HTML, CSS, and JavaScript
- Node.js built-in test runner
Project Structure
Assignment 2/
├── public/
│   ├── app.js
│   ├── bg.jpg
│   ├── index.html
│   └── styles.css
├── src/
│   ├── app.js
│   ├── server.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validateTask.js
│   ├── routes/
│   │   └── tasks.js
│   └── store/
│       └── taskStore.js
├── tests/
│   └── tasks.test.js
├── .gitignore
├── package.json
├── package-lock.json
├── postman_collection.json
└── README.md
Installation and Setup
Requirements
- Node.js (v18 or later recommended)
- npm
Run the project
1. Download or clone this repository.
2. Open the project folder in a terminal.
3. Install the dependencies:
   npm install
4. Start the server:
   npm start
5. Open the application in your browser:
   - Web application: http://localhost:3000/
   - API information: http://localhost:3000/api
The server uses port 3000 by default. You can set the PORT environment variable to use another port.
Development mode
To run the server with Node.js watch mode:
npm run dev
API Endpoints
Base URL: http://localhost:3000
Method	Endpoint	Description
GET	/tasks	Get the task list, with optional filtering, sorting, and pagination
GET	/tasks/:id	Get one task by ID
POST	/tasks	Create a new task
PUT	/tasks/:id	Update a task
DELETE	/tasks/:id	Delete a task


Task data
A task contains the following fields:
Field	Type	Description
id	Number	Automatically generated task ID
title	String	Task title (required)
description	String	Task description (required)
completed	Boolean	Task status; defaults to false
createdAt	String	Creation time in ISO format
updatedAt	String	Last update time in ISO format


Create a task
POST /tasks

Request body:
{
  "title": "Complete assignment",
  "description": "Finish the Task Manager API",
  "completed": false
}
A successful request returns 201 Created and the new task.
List tasks
GET /tasks

Optional query parameters:
Parameter	Description	Default
page	Page number (must be at least 1)	1
limit	Number of tasks per page (1–100)	10
completed	Filter by true or false	No filter
search	Search task titles and descriptions	No search
sortBy	Sort field: id, title, active, completed, createdAt, or updatedAt	id
order	Sort direction: asc or desc	asc


Example:
http://localhost:3000/tasks?page=1&limit=5&completed=false&sortBy=title&order=asc
The list response includes the tasks, pagination details, and task statistics.
Get, update, or delete a task
Use the task ID in the URL. For example:
GET    /tasks/1
PUT    /tasks/1
DELETE /tasks/1
For an update, send a JSON body containing the task's title and description, and optionally its completed status.
Testing
Run the automated tests with:
npm test
The tests cover task creation, retrieval, updating, deletion, validation, filtering, sorting, pagination, and error handling.
  Testing with Postman
  1. Start the server using npm start.
  2. Open Postman.
  3. Select Import.
  4. Import postman_collection.json from the project folder.
  5. Send the requests to test the API.
  Data Storage Note
  This project uses in-memory storage. Tasks are not saved permanently and will be cleared when the server restarts.