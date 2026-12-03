
const API_URL = "http://127.0.0.1:8000";

async function loadPageData(url, elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  try {
    const res = await fetch(url);
    const data = await res.json();
    const list = Array.isArray(data) ? data : (data.contacts || data.data || []);
    if (!list.length) {
      el.innerHTML = "<p>No data yet</p>";
      return;
    }
    el.innerHTML = list.map(item => {
      const name = item.name || item.contact_name || item.event_type || item.type || "Item";
      const phone = item.phone || item.phone_number || item.message || `${item.severity || ""} - ${item.status || ""} - ${item.created_at || ""}`;
      return `<div style="border:1px solid #ccc;padding:8px;margin:5px 0;border-radius:8px;"><b>${name}</b><br>${phone}</div>`;
    }).join("");
  } catch (e) {
    console.log("Load failed:", e);
    el.innerHTML = "<p>Could not load data - is backend running on 8000?</p>";
  }
}
async function checkSystem() {

    const backendStatus =
        document.getElementById("backendStatus");

    const databaseStatus =
        document.getElementById("databaseStatus");
    if (!backendStatus || !databaseStatus) return;
    backendStatus.textContent = "Checking backend...";
    databaseStatus.textContent = "Checking database...";

    try {

        const backendResponse =
            await fetch(`${API_URL}/api/health`);

        if (!backendResponse.ok) {
            throw new Error("Backend health check failed");
        }

        const backendData = await backendResponse.json();

        backendStatus.textContent =
            `Backend: ${backendData.status}`;

        const dbResponse =
            await fetch(`${API_URL}/api/db-check`);

        const dbData = await dbResponse.json();

        databaseStatus.textContent =
            `Database: ${dbData.database}`;

    } catch (error) {

        backendStatus.textContent =
            "Backend: Connection failed";

        databaseStatus.textContent =
            "Database: Not checked";

        console.error(error);
    }
}
let contacts = JSON.parse(localStorage.getItem('sos_contacts') || '[]');

function addContact(){
  let name = document.getElementById('contactName').value.trim();
  let phone = document.getElementById('contactPhone').value.trim();
  if(!name || !phone){ alert('Enter name and phone'); return; }
  contacts.push({name, phone});
  localStorage.setItem('sos_contacts', JSON.stringify(contacts));
  document.getElementById('contactName').value = '';
  document.getElementById('contactPhone').value = '';
  showContacts();
}

function deleteContact(i){
  contacts.splice(i,1);
  localStorage.setItem('sos_contacts', JSON.stringify(contacts));
  showContacts();
}

function showContacts(){
  let list = document.getElementById('contactList');
  if(contacts.length === 0){
    list.innerHTML = '<p style="color:gray;">No contacts yet. Add Dhanutri first.</p>';
    return;
  }
  list.innerHTML = contacts.map((c,i)=>`
    <div style="display:flex; justify-content:space-between; background:#f5f5f5; padding:10px; border-radius:8px; margin:5px 0;">
      <span><b>${c.name}</b><br>${c.phone}</span>
      <button onclick="deleteContact(${i})" style="background:red; color:white; border:none; border-radius:6px; padding:5px 10px;">X</button>
    </div>
  `).join('');
}
showContacts();
async function triggerTestSOS() {

    const result = document.getElementById("emergencyResult") || document.getElementById("sosMessage");
    const button = document.getElementById("sosButton");

    button.disabled = true;
    result.textContent = "Creating test emergency...";

    try {

        const response = await fetch("/api/emergencies/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            user_id: "1",
            event_type: "SOS",
            severity: "CRITICAL",
            latitude: null,
            longitude: null,
            location_accuracy: null
        })
    });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Could not create emergency"
            );
        }

        result.textContent =
            `Test emergency created. Event ID: ${data.event_id}. ` +
            `Simulated notifications: ${data.notifications.length}.`;

    } catch (error) {

        result.textContent = `Error: ${error.message}`;

        console.error(error);

    } finally {

        button.disabled = false;

    }
}
async function activateSOS() {
    if (!navigator.geolocation) {
        alert("Location is not supported by this browser.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            console.log("Latitude:", latitude);
            console.log("Longitude:", longitude);

            alert("Location obtained. Preparing emergency request.");

            // Connect your existing SOS API endpoint here.
        },
        () => {
            alert("Unable to access your location.");
        }
    );
}
function updateEmergencyStatus(status, stage) {
    document.getElementById("emergencyStatus").textContent =
        "Status: " + status;

    document.getElementById("escalationStage").textContent =
        "Escalation Stage: " + stage;
}
function getLocation() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        function(position) {
            document.getElementById("locationStatus").textContent =
                "Location available";

            document.getElementById("latitude").textContent =
                "Latitude: " + position.coords.latitude;

            document.getElementById("longitude").textContent =
                "Longitude: " + position.coords.longitude;
        },
        function() {
            document.getElementById("locationStatus").textContent =
                "Location permission denied or unavailable";
        }
    );
}

const sosBtn = document.getElementById("sosButton");
if (sosBtn) {
  sosBtn.addEventListener("click", triggerTestSOS);
}
// Add Emergency Contact
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const msg = document.getElementById("contactMessage");
    const name = document.getElementById("contactName").value.trim();
    const phone = document.getElementById("contactPhone").value.trim();

    if (!name || !phone) {
      msg.textContent = "Please enter name and phone.";
      return;
    }

    msg.textContent = "Adding contact...";

    try {
      const res = await fetch("http://127.0.0.1:8000/api/contacts/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: "1",
          name: name,
          phone: phone,
          priority: 1,
          relationship: "Other",
          preferred_channel: "sms",
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail));
      }

      msg.textContent = `Added: ${data.name} - ${data.phone}`;
      contactForm.reset();
      // Reload list
      loadPageData("http://127.0.0.1:8000/api/contacts/?user_id=1", "contactList");

    } catch (err) {
      msg.textContent = `Error: ${err.message}`;
      console.error(err);
    }
  });
}
async function loadNotifications(){
  // get latest emergency id from /api/emergencies/?user_id=1, then fetch /{id}/notifications
  // render to #notifiedContacts and #escalationHistory
}
loadPageData("http://127.0.0.1:8000/api/contacts/?user_id=1", "contactList");
loadPageData("http://127.0.0.1:8000/api/emergencies/?user_id=1", "historyData");

// Check the system when the page loads
window.addEventListener("DOMContentLoaded", checkSystem);
