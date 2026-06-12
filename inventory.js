document.addEventListener('DOMContentLoaded', function() {
    if (performance.navigation.type === 1 || 
        (performance.getEntriesByType && 
         performance.getEntriesByType("navigation").length > 0 && 
         performance.getEntriesByType("navigation")[0].type === "reload")) {
        window.location.href = 'index.html';
    }
});

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    getDocs,
    query,
    where,
    orderBy,
    limit,
    doc,
    updateDoc,
    onSnapshot,
    serverTimestamp,
    getDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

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

// DOM Elements
const bloodStockElement = document.getElementById('bloodStock');
const activityLogElement = document.getElementById('activityLog');
const inventoryStats = document.getElementById('inventoryStats');
const pendingContainer = document.getElementById('pendingRequests');

// Blood Types and Global Variables
const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
let bloodStock = {};
let pendingRequests = [];

// Initialize Inventory with Real-time Updates
function initInventory() {
    // Initialize blood stock counts
    bloodTypes.forEach(type => {
        bloodStock[type] = 0;
    });

    // Real-time blood stock listener
    const donorsRef = collection(db, 'donors');
    
    bloodTypes.forEach(type => {
        const q = query(donorsRef, 
            where('bloodType', '==', type),
            where('status', '==', 'available')
        );
        
        onSnapshot(q, (snapshot) => {
            bloodStock[type] = snapshot.size;
            updateBloodStockDisplay();
        });
    });

    // Real-time activity listener
    const requestsRef = collection(db, 'requests');
    const activityQuery = query(requestsRef, orderBy('requestedAt', 'desc'), limit(10));
    
    onSnapshot(activityQuery, (snapshot) => {
        updateActivityLog(snapshot);
        updateInventoryStats();
    });

    // Initialize delivery panel
    initDeliveryPanel();
}

// Update blood stock display
function updateBloodStockDisplay() {
    if (!bloodStockElement) return;
    
    bloodStockElement.innerHTML = '';
    let totalStock = 0;
    let criticalItems = 0;

    bloodTypes.forEach(type => {
        const count = bloodStock[type] || 0;
        totalStock += count;
        if (count <= 2) criticalItems++;

        const bloodTypeElement = document.createElement('div');
        bloodTypeElement.className = `blood-type ${count <= 2 ? 'critical-stock' : count <= 5 ? 'low-stock' : ''}`;
        bloodTypeElement.innerHTML = `
            <h3>${type}</h3>
            <div class="blood-quantity">${count}</div>
            <div class="blood-status">
                ${count > 5 ? '🟢 STOCKED' : count > 2 ? '🟡 LOW' : '🔴 CRITICAL'}
            </div>
            <div class="blood-bar">
                <div class="blood-fill" style="width: ${Math.min(100, count * 10)}%"></div>
            </div>
        `;
        bloodStockElement.appendChild(bloodTypeElement);
    });

    // Update header stats if element exists
    if (inventoryStats) {
        inventoryStats.innerHTML = `
            <span class="stat-total">TOTAL UNITS: ${totalStock}</span>
            <span class="stat-critical">CRITICAL: ${criticalItems}</span>
        `;
    }
}

// Update activity log
function updateActivityLog(snapshot) {
    if (!activityLogElement) return;
    
    activityLogElement.innerHTML = '';
    snapshot.forEach(doc => {
        const request = doc.data();
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        activityItem.innerHTML = `
            <div class="activity-header">
                <span class="activity-date">${request.requestedAt?.toDate().toLocaleString()}</span>
                <span class="activity-status ${request.status}">
                    ${request.status.toUpperCase()}
                </span>
            </div>
            <div class="activity-desc">
                ${request.quantity} unit(s) of ${request.bloodType}
                ${request.status === 'delivered' ? 
                    `(Delivered at ${request.deliveredAt?.toDate().toLocaleTimeString()})` : ''}
            </div>
            <div class="activity-hospital">${request.hospital}</div>
        `;
        activityLogElement.appendChild(activityItem);
    });
}

// Initialize delivery panel
function initDeliveryPanel() {
    if (!pendingContainer) return;
    
    const requestsRef = collection(db, 'requests');
    const q = query(requestsRef, where('status', '==', 'pending'));
    
    onSnapshot(q, (snapshot) => {
        pendingRequests = snapshot.docs;
        updateDeliveryPanel();
    });
}

// Update delivery panel UI
function updateDeliveryPanel() {
    if (!pendingContainer) return;
    
    pendingContainer.innerHTML = '';
    
    pendingRequests.forEach(doc => {
        const request = doc.data();
        const requestCard = document.createElement('div');
        requestCard.className = 'request-card';
        requestCard.innerHTML = `
            <div class="request-info">
                <span class="request-date">${request.requestedAt?.toDate().toLocaleString()}</span>
                <span class="request-hospital">${request.hospital}</span>
            </div>
            <span class="request-blood">${request.bloodType}</span>
            <span class="request-quantity">${request.quantity} unit(s)</span>
            <div class="request-actions">
                <span class="status-badge status-pending">Pending</span>
                <button class="deliver-btn" data-id="${doc.id}">Mark Delivered</button>
            </div>
        `;
        pendingContainer.appendChild(requestCard);
    });
    
    // Add event listeners to all deliver buttons
    document.querySelectorAll('.deliver-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const requestId = e.target.getAttribute('data-id');
            await markAsDelivered(requestId);
        });
    });
}

// Mark request as delivered
async function markAsDelivered(requestId) {
    try {
        const requestRef = doc(db, 'requests', requestId);
        await updateDoc(requestRef, {
            status: 'delivered',
            deliveredAt: serverTimestamp()
        });
        
        // Visual feedback
        const btn = document.querySelector(`.deliver-btn[data-id="${requestId}"]`);
        if (btn) {
            btn.textContent = '✓ Delivered';
            btn.style.borderColor = 'var(--matrix-green)';
            btn.style.color = 'var(--matrix-green)';
            btn.disabled = true;
            
            // Update status badge
            const badge = btn.previousElementSibling;
            if (badge) {
                badge.className = 'status-badge status-delivered';
                badge.textContent = 'Delivered';
            }
        }
        
    } catch (error) {
        console.error("Delivery update failed:", error);
        alert('⚠️ Failed to update delivery status');
    }
}

// Process blood request
async function processBloodRequest(bloodType, quantity, requesterName, hospital) {
    try {
        // Get available donors
        const donorsRef = collection(db, 'donors');
        const q = query(donorsRef, 
            where('bloodType', '==', bloodType),
            where('status', '==', 'available')
        );
        
        const querySnapshot = await getDocs(q);
        const availableDonors = querySnapshot.size;
        
        if (availableDonors < quantity) {
            throw new Error(`Only ${availableDonors} units available for ${bloodType}`);
        }

        // Update donor status (mark as used)
        const batch = [];
        querySnapshot.docs.slice(0, quantity).forEach(docSnapshot => {
            const donorRef = doc(db, 'donors', docSnapshot.id);
            batch.push(updateDoc(donorRef, { status: 'used' }));
        });

        await Promise.all(batch);
        
        // Create request
        await addDoc(collection(db, 'requests'), {
            bloodType,
            quantity,
            requesterName,
            hospital,
            status: 'pending',
            requestedAt: serverTimestamp()
        });
        
        return true;
        
    } catch (error) {
        console.error("Request processing failed:", error);
        throw error;
    }
}

// Initialize everything
document.addEventListener('DOMContentLoaded', () => {
    initInventory();
});