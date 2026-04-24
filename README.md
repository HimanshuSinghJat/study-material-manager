# Study Material Manager

A full-stack web application to upload, organize, and manage study materials with authentication and a folder-based structure.

---

## Live Demo

Frontend: https://your-app.netlify.app  
Backend: https://your-backend.onrender.com  

---

## Features

- User authentication using JWT (Login and Signup)
- Create and manage folders
- Upload study materials (PDF, images, documents, etc.)
- View files inside folders
- Download and delete files
- User profile with name and email
- Clean and responsive user interface

---

## Tech Stack

Frontend: HTML, CSS, JavaScript  
Backend: Node.js, Express.js  
Database: MongoDB Atlas  
Authentication: JWT, bcrypt  
File Storage: Cloudinary  
Deployment: Netlify (Frontend), Render (Backend)  

---

## Project Structure

---

study-material-manager/
│── frontend/
│   ├── index.html
│   ├── login.html
│   ├── signup.html
│   └── view.html
│
│── models/
│   ├── User.js
│   └── Material.js
│
│── server.js
│── package.json
│── .env.example
│── README.md

---

## Environment Variables

Create a `.env` file in the root directory and add the following:

MONGO_URI=your_mongodb_connection  
JWT_SECRET=your_secret_key  

CLOUDINARY_CLOUD_NAME=your_cloud_name  
CLOUDINARY_API_KEY=your_api_key  
CLOUDINARY_API_SECRET=your_api_secret  

---

## Future Improvements

- Search functionality
- Dark mode UI
- Dashboard with statistics
- Separate Folder model for scalability
- Shareable file links

---

## Author

Himanshu Singh Jat    

---

## Note

This project was built as a full-stack application demonstrating authentication, file management, and cloud storage integration.