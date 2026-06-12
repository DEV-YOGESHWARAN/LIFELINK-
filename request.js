document.addEventListener('DOMContentLoaded', function() {
    // Redirect if page is reloaded
    if (performance.navigation.type === 1 || 
        (performance.getEntriesByType && 
         performance.getEntriesByType("navigation").length > 0 && 
         performance.getEntriesByType("navigation")[0].type === "reload")) {
        window.location.href = 'index.html';
    }
});

// Redirect if form was previously submitted
if (sessionStorage.getItem('formSubmitted') === 'true') {
    sessionStorage.removeItem('formSubmitted');
    window.location.href = 'index.html';
}

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    addDoc,
    serverTimestamp,
    query,
    where,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDKHycDClWnhmUmOEK7B-L8YMTl5YygZI4",
    authDomain: "login-form-3050d.firebaseapp.com",
    projectId: "login-form-3050d",
    storageBucket: "login-form-3050d.appspot.com",
    messagingSenderId: "835920780472",
    appId: "1:835920780472:web:f6a0e384b1b6986acca84d"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// DOM Elements
const requestForm = document.getElementById('requestForm');
const submitBtn = document.querySelector('#requestForm button[type="submit"]');
const donorListContainer = document.getElementById('availableDonorList');
const donorSection = document.getElementById('availableDonorsContainer');

// Form Submission
requestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Disable button during submission
    submitBtn.disabled = true;
    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = 'Processing...';

    const requesterName = document.getElementById('requesterName').value.trim();
    const bloodType = document.getElementById('requestBloodType').value;
    const quantity = parseInt(document.getElementById('requestQuantity').value);
    const hospital = document.getElementById('requestHospital').value.trim();

    try {
        // Validate inputs
        if (!requesterName || !hospital) {
            throw new Error('Please fill all required fields');
        }
        if (isNaN(quantity) || quantity < 1) {
            throw new Error('Please enter a valid quantity (minimum 1 unit)');
        }

        // Clear previous donor list
        if (donorListContainer) donorListContainer.innerHTML = '';
        if (donorSection) donorSection.style.display = 'none';

        // Check blood availability from 'donors' collection
        const donorsRef = collection(db, 'donors');
        const q = query(donorsRef, 
            where('bloodType', '==', bloodType),
            where('status', '==', 'available')
        );
        
        const querySnapshot = await getDocs(q);
        const availableDonors = querySnapshot.size;
        
        // Display available donors if they exist
        if (querySnapshot.size > 0 && donorListContainer && donorSection) {
            querySnapshot.forEach(doc => {
                const donorData = doc.data();
                const li = document.createElement('li');
                li.className = 'cyber-donor-item';
                li.innerHTML = `
                    <span class="donor-name">${donorData.name || 'Anonymous'}</span>
                    <span class="donor-blood">${donorData.bloodType}</span>
                    <span class="donor-location">${donorData.location || 'Location not specified'}</span>
                `;
                donorListContainer.appendChild(li);
            });
            donorSection.style.display = 'block';
        }

        if (availableDonors === 0) {
            throw new Error(`No donors available for blood type ${bloodType}. Please try again later.`);
        }
        
        if (availableDonors < quantity) {
            throw new Error(`Only ${availableDonors} donor(s) available for ${bloodType} (you requested ${quantity}). See available donors below.`);
        }

        // Add request to Firestore
        await addDoc(collection(db, 'requests'), {
            requesterName,
            bloodType,
            quantity,
            hospital,
            status: 'pending',
            requestedAt: serverTimestamp(),
            matchedDonors: []
        });

        // Show success message and redirect
        alert(`✅ Success! Your request for ${quantity} unit(s) of ${bloodType} blood has been submitted.\n\nYou will be redirected shortly.`);
        sessionStorage.setItem('formSubmitted', 'true');
       
        
    } catch (error) {
        console.error('Error:', error);
        alert(`⚠️ ${error.message}`);
        
        // If there are some donors available (just not enough), don't show "Try Again"
        if (!error.message.includes('Only') && !error.message.includes('No donors')) {
            submitBtn.textContent = 'Try Again';
        } else {
            submitBtn.textContent = originalBtnText;
        }
    } finally {
        submitBtn.disabled = false;
    }
});