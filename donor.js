  document.addEventListener('DOMContentLoaded', function() {
    if (performance.navigation.type === 1 || (performance.getEntriesByType && performance.getEntriesByType("navigation").length > 0 && performance.getEntriesByType("navigation")[0].type === "reload")) {
      window.location.href = 'index.html';
    }
  });
// If page is refreshed after submission, redirect to index.html
if (sessionStorage.getItem('formSubmitted') === 'true') {
  sessionStorage.removeItem('formSubmitted');
  window.location.href = 'index.html';
}

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDKHycDClWnhmUmOEK7B-L8YMTl5YygZI4",
  authDomain: "login-form-3050d.firebaseapp.com",
  projectId: "login-form-3050d",
  storageBucket: "login-form-3050d.appspot.com",
  messagingSenderId: "835920780472",
  appId: "1:835920780472:web:f6a0e384b1b6986acca84d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.getElementById("donorForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  
  const submitBtn = e.target.querySelector("button[type='submit']");
  const originalBtnText = submitBtn.textContent;
  
  try {
    // Show loading state
    submitBtn.disabled = true;
    submitBtn.textContent = "Registering...";
    
    // Get and validate inputs (same validation as before)
    const name = document.getElementById("donorName").value.trim();
    const age = parseInt(document.getElementById("donorAge").value);
    const bloodType = document.getElementById("donorBlood").value.toUpperCase();
    const phone = document.getElementById("donorPhone").value.trim();
    const location = document.getElementById("donorLocation").value.trim();
    
    // Validation checks
    if (!name) throw new Error("Name is required");
    if (isNaN(age) || age < 18 || age > 65) throw new Error("Age must be 18-65");
    if (!/^\d{10}$/.test(phone)) throw new Error("Phone must be 10 digits");
    if (!location) throw new Error("Location is required");

    // Add to Firestore
    const docRef = await addDoc(collection(db, "donors"), {
      name,
      age,
      bloodType,
      phone,
      location,
      status: "available",
      createdAt: serverTimestamp()
    });

    // SUCCESS HANDLING
    // 1. Show alert popup
    alert("Donor registered successfully!\n\n" + 
          `Name: ${name}\n` +
          `Blood Type: ${bloodType}\n` +
          `Location: ${location}`);
    
    // 2. Update success message in UI
    document.getElementById("donorSuccess").textContent = "Donor registered successfully!";
    document.getElementById("donorSuccess").style.color = "green";
    
    // 3. Reset form
    document.getElementById("donorForm").reset();
    
    console.log("Donor added with ID:", docRef.id);

  } catch (error) {
    // ERROR HANDLING
    // 1. Show alert popup
    alert(`Error: ${error.message}`);
    
    // 2. Update error message in UI
    document.getElementById("donorSuccess").textContent = error.message;
    document.getElementById("donorSuccess").style.color = "red";
    
    console.error("Registration failed:", error);
    
  } finally {
    // Reset button state
    submitBtn.disabled = false;
    submitBtn.textContent = originalBtnText;
  }
});