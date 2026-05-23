/* ========== AUTHENTICATION ========== */

function logout(){
  // Preserve user data but clear login flag so data remains for reuse
  try {
    localStorage.loggedIn = 'false';
  } catch(e) {
    console.error('Failed to set logout flag', e);
  }
  location = 'login.html';
}

/* ========== NOTIFICATIONS ========== */
function requestNotificationPermission(){
  if (!('Notification' in window)) return Promise.resolve(false);
  try{
    if (Notification.permission === 'granted') return Promise.resolve(true);
    if (Notification.permission !== 'denied') {
      return Notification.requestPermission().then(p => p === 'granted');
    }
  }catch(e){ console.error('Notification permission error', e); }
  return Promise.resolve(false);
}

function ensureToastContainer(){
  if(document.getElementById('appToastContainer')) return;
  const c = document.createElement('div');
  c.id = 'appToastContainer';
  c.style.position = 'fixed';
  c.style.right = '20px';
  c.style.bottom = '20px';
  c.style.zIndex = 99999;
  c.style.display = 'flex';
  c.style.flexDirection = 'column';
  c.style.gap = '8px';
  document.body.appendChild(c);
}

function showToast(message, timeout = 4000){
  try{
    ensureToastContainer();
    const c = document.getElementById('appToastContainer');
    const t = document.createElement('div');
    t.innerText = message;
    t.style.background = 'rgba(0,0,0,0.8)';
    t.style.color = 'white';
    t.style.padding = '10px 14px';
    t.style.borderRadius = '8px';
    t.style.boxShadow = '0 6px 18px rgba(0,0,0,0.2)';
    t.style.maxWidth = '320px';
    t.style.opacity = '1';
    t.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    c.appendChild(t);
    setTimeout(()=>{ t.style.opacity = '0'; t.style.transform = 'translateY(6px)'; }, timeout);
    setTimeout(()=>{ if(t.parentNode) t.parentNode.removeChild(t); }, timeout + 400);
  }catch(e){ console.error('Toast error', e); }
}

function notify(title, options){
  options = options || {};
  try{
    if ('Notification' in window && Notification.permission === 'granted'){
      new Notification(title, { body: options.body || '', icon: options.icon || undefined, tag: options.tag || undefined });
      return;
    }
  }catch(e){ console.error('Notification show error', e); }
  showToast((title || '') + (options && options.body ? ' — ' + options.body : ''));
}

/* ================== TASK MANAGEMENT SYSTEM ================== */

let currentFilter = 'all';

function getTasks(){
  try {
    return JSON.parse(localStorage.tasks) || [];
  } catch(e) {
    localStorage.tasks = JSON.stringify([]);
    return [];
  }
}

function saveTasks(tasks){
  try {
    localStorage.tasks = JSON.stringify(tasks);
    return true;
  } catch(e) {
    console.error('Error saving tasks:', e);
    return false;
  }
}

function addTask(){
  const taskForm = document.getElementById('taskForm');
  if(!taskForm) return;
  
  const title = document.getElementById('taskTitle').value.trim();
  const description = document.getElementById('taskDescription').value.trim();
  const priority = document.getElementById('taskPriority').value;
  const dueDate = document.getElementById('taskDueDate').value;

  if(!title){
    alert('Please enter a task title');
    return;
  }

  const newTask = {
    id: Date.now(),
    title: title,
    description: description,
    priority: priority,
    dueDate: dueDate,
    completed: false,
    createdAt: new Date().toISOString()
  };

  const tasks = getTasks();
  tasks.push(newTask);
  saveTasks(tasks);
  
  taskForm.reset();
  loadTasks();
  updateStats();
  if (typeof notify === 'function') notify('Task added');
}

function deleteTask(taskId){
  if(confirm('Are you sure you want to delete this task?')){
    let tasks = getTasks();
    tasks = tasks.filter(t => t.id !== taskId);
    saveTasks(tasks);
    loadTasks();
    updateStats();
    if (typeof notify === 'function') notify('Task deleted');
  }
}

function toggleTaskComplete(taskId){
  let tasks = getTasks();
  const task = tasks.find(t => t.id === taskId);
  if(task){
    task.completed = !task.completed;
    saveTasks(tasks);
    loadTasks();
    updateStats();
    if (typeof notify === 'function') notify(task.completed ? 'Task marked complete' : 'Task marked pending');
  }
}

function editTask(taskId){
  let tasks = getTasks();
  const task = tasks.find(t => t.id === taskId);
  if(!task) return;

  const newTitle = prompt('Edit task title:', task.title);
  if(newTitle !== null && newTitle.trim()){
    task.title = newTitle.trim();
    const newDescription = prompt('Edit description:', task.description);
    if(newDescription !== null){
      task.description = newDescription;
      saveTasks(tasks);
      loadTasks();
      updateStats();
    }
  }
}

function setFilter(filter){
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');
  loadTasks();
}

function getFilteredTasks(){
  let tasks = getTasks();
  
  switch(currentFilter){
    case 'completed':
      return tasks.filter(t => t.completed);
    case 'pending':
      return tasks.filter(t => !t.completed);
    case 'high':
      return tasks.filter(t => t.priority === 'high');
    case 'black':
      return tasks.filter(t => t.priority === 'black');
    default:
      return tasks;
  }
}

function loadTasks(){
  const taskList = document.getElementById('taskList');
  if(!taskList) return;

  taskList.innerHTML = "";
  const tasks = getFilteredTasks();

  if(tasks.length === 0){
    taskList.innerHTML = '<li class="empty-state">📭 No tasks found. Create one to get started!</li>';
    return;
  }

  tasks.forEach((t) => {
    const li = document.createElement("li");
    li.className = `task-item priority-${t.priority} ${t.completed ? 'completed' : ''}`;
    
    const dueDate = t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'No date';
    
    li.innerHTML = `
      <div class="task-content">
        <input type="checkbox" class="task-checkbox" ${t.completed ? 'checked' : ''} 
               onchange="toggleTaskComplete(${t.id})">
        <div class="task-details">
          <h4 class="task-title">${escapeHtml(t.title)}</h4>
          ${t.description ? `<p class="task-description">${escapeHtml(t.description)}</p>` : ''}
          <div class="task-meta">
            <span class="task-priority priority-${t.priority}">${t.priority.toUpperCase()}</span>
            <span class="task-date">📅 ${dueDate}</span>
          </div>
        </div>
      </div>
      <div class="task-actions">
        <button class="task-btn edit-btn" onclick="editTask(${t.id})">✏️ Edit</button>
        <button class="task-btn delete-btn" onclick="deleteTask(${t.id})">🗑️ Delete</button>
      </div>
    `;
    taskList.appendChild(li);
  });
}

function updateStats(){
  const allTasks = getTasks();
  const completed = allTasks.filter(t => t.completed).length;
  const pending = allTasks.filter(t => !t.completed).length;

  const totalEl = document.getElementById('totalTasks');
  const completedEl = document.getElementById('completedTasks');
  const pendingEl = document.getElementById('pendingTasks');

  if(totalEl) totalEl.textContent = allTasks.length;
  if(completedEl) completedEl.textContent = completed;
  if(pendingEl) pendingEl.textContent = pending;
}

function escapeHtml(text){
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/* TASK INITIALIZATION */
function initTaskManager(){
  const taskForm = document.getElementById('taskForm');
  const filterBtns = document.querySelectorAll('.filter-btn');
  
  if(taskForm){
    taskForm.addEventListener('submit', function(e){
      e.preventDefault();
      addTask();
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', function(){
      setFilter(this.dataset.filter);
    });
  });

  loadTasks();
  updateStats();
}

/* PROFILE LOAD */
window.addEventListener('DOMContentLoaded', function(){
  
  // Initialize task manager if on task page
  if(document.getElementById('taskForm')){
    initTaskManager();
  }

  // Profile page initialization
  if(document.getElementById('editName')){
    const editName = document.getElementById('editName');
    const editEmail = document.getElementById('editEmail');
    const taskCount = document.getElementById('taskCount');
    const profilePic = document.getElementById('profilePic');

    if(editName) editName.value = localStorage.name || '';
    if(editEmail) editEmail.value = localStorage.email || '';

    let tasks = JSON.parse(localStorage.tasks) || [];
    if(taskCount) taskCount.innerText = tasks.length;

    if(localStorage.photo && profilePic) profilePic.src = localStorage.photo;
  }

  // Dashboard welcome message
  if(document.getElementById('userNameCard')){
    const userNameCard = document.getElementById('userNameCard');
    if(userNameCard) userNameCard.innerText = 'Welcome, ' + (localStorage.name || 'User');
  }

  // Request notification permission on load (non-blocking)
  try{ requestNotificationPermission().then(granted => { if(!granted) showToast('Enable notifications in your browser to receive alerts.'); }); }catch(e){/* ignore */}
  
  // Apply saved app settings (dark mode / compact list)
  try{
    // Ensure theme CSS exists on every page so classes have effect
    (function _ensureThemeStyles(){
      if(document.getElementById('appThemeStyles')) return;
      const css = `
        /* Base dark theme (scoped to body.dark) */
        body.dark { background: #0b1220 !important; color: #e6eef9 !important; }
        body.dark a { color: #9fb4ff !important; }

        /* Navbar / header */
        body.dark .navbar, body.dark .dashboard-navbar, body.dark header, body.dark nav { background: linear-gradient(135deg,#374151,#0f1724) !important; color: #e6eef9 !important; }
        body.dark .menu-btn, body.dark .navbar-btn, body.dark .nav-btn { background: rgba(255,255,255,0.06) !important; color: #e6eef9 !important; border: 1px solid rgba(255,255,255,0.04) !important; }

        /* Cards and sections */
        body.dark .card, body.dark .stat-card, body.dark .section, body.dark .quick-actions, body.dark .recent-tasks { background: #0f1724 !important; color: #e6eef9 !important; box-shadow: 0 8px 32px rgba(0,0,0,0.6) !important; }
        body.dark .btn-primary, body.dark .action-btn { background: linear-gradient(135deg,#4f46e5,#7c3aed) !important; color: #fff !important; }

        /* Tasks list */
        body.dark .task-item, body.dark li.task-item, body.dark .task-preview-item { background: #0b1220 !important; color: #e6eef9 !important; border: 1px solid rgba(255,255,255,0.03) !important; }
        body.dark .task-title, body.dark .task-description, body.dark .task-meta, body.dark .task-status { color: #cfe3ff !important; }
        body.dark .task-item.priority-high { background: #2b1114 !important; }
        body.dark .task-item.priority-medium { background: #271a09 !important; }
        body.dark .task-item.priority-low { background: #0b2616 !important; }
        body.dark .task-item.priority-black { background: #0b0b0b !important; border-left-color: rgba(255,255,255,0.06) !important; }
        body.dark .task-priority.priority-black { background: #111 !important; color: #e6eef9 !important; }

        /* Sidebar */
        body.dark #sidebar, body.dark aside, body.dark .sidebar { background: linear-gradient(180deg,#0f1724,#0b1220) !important; color: #e6eef9 !important; }
        body.dark #sidebar a, body.dark .sidebar-link { color: #e6eef9 !important; }

        /* Inputs */
        body.dark input, body.dark textarea, body.dark select {
          background: #0b1220 !important; color: #e6eef9 !important; border: 1px solid rgba(255,255,255,0.06) !important;
        }
        body.dark input::placeholder, body.dark textarea::placeholder { color: rgba(230,238,249,0.5) !important; }

        /* Overlay stronger */
        body.dark #overlay, body.dark #sidebarOverlay { background: rgba(0,0,0,0.6) !important; }

        /* Compact mode adjustments (kept scoped to body.compact) */
        body.compact .row { padding: 6px 0 !important; }
        body.compact .card, body.compact .section { padding: 12px !important; }
        body.compact .task-item { padding: 8px !important; }
        body.compact .task-title { font-size: 14px !important; }

        /* Small helper styles for toast container */
        body.dark #appToastContainer div { background: rgba(255,255,255,0.06) !important; color: #e6eef9 !important; }
      `;
      const s = document.createElement('style');
      s.id = 'appThemeStyles';
      s.appendChild(document.createTextNode(css));
      document.head.appendChild(s);
    })();
    const appSettings = JSON.parse(localStorage.appSettings || '{}');
    if(appSettings.darkMode){ document.body.classList.add('dark'); }
    if(appSettings.compactList){ document.body.classList.add('compact'); }
    try{
      const dbtn = document.getElementById('darkModeBtn');
      if(dbtn) dbtn.innerText = document.body.classList.contains('dark') ? '☀️' : '🌙';
    }catch(e){}
  }catch(e){ /* ignore */ }
  
  // Sidebar toggle handlers (task and dashboard pages)
  try{
    const toggle = document.getElementById('sidebarToggle') || document.querySelector('.menu-btn') || document.querySelector('.sidebar-toggle');
    const closeBtn = document.getElementById('sidebarClose');
    const overlay = document.getElementById('sidebarOverlay');
    if(toggle) toggle.addEventListener('click', toggleMenu);
    if(closeBtn) closeBtn.addEventListener('click', toggleMenu);
    if(overlay) overlay.addEventListener('click', toggleMenu);
    // close sidebar when clicking a sidebar link on small screens
    document.querySelectorAll('.sidebar-link').forEach(a=> a.addEventListener('click', function(){
      // let link act normally but close overlay/menu
      setTimeout(()=>{ if(window.innerWidth < 900) toggleMenu(); }, 50);
    }));
  }catch(e){/* ignore */}
});

/* PROFILE SAVE */
function saveProfile(){
  const editName = document.getElementById('editName');
  const editEmail = document.getElementById('editEmail');
  const newPass = document.getElementById('newPass');

  if(editName) localStorage.name = editName.value;
  if(editEmail) localStorage.email = editEmail.value;
  if(newPass && newPass.value !== '') localStorage.password = newPass.value;
  
  if (typeof notify === 'function') notify('Profile updated'); else alert('Profile Updated Successfully!');
}

/* PHOTO UPLOAD */
function uploadPhoto(e){
  const profilePic = document.getElementById('profilePic');
  if(!profilePic) return;

  let reader = new FileReader();
  reader.onload = function(){
    localStorage.photo = reader.result;
    profilePic.src = reader.result;
    if (typeof notify === 'function') notify('Photo updated successfully'); else alert('Photo updated successfully!');
  }
  reader.readAsDataURL(e.target.files[0]);
}

/* DARK MODE */
function toggleDark(){
  // Toggle body class
  document.body.classList.toggle("dark");
  // Persist into appSettings so settings page stays in sync
  try{
    const s = JSON.parse(localStorage.appSettings || '{}');
    s.darkMode = document.body.classList.contains('dark');
    localStorage.appSettings = JSON.stringify(s);
  }catch(e){
    try{ localStorage.appSettings = JSON.stringify({ darkMode: document.body.classList.contains('dark') }); }catch(_e){}
  }
  // Update navbar toggle icon if present
  try{
    const btn = document.getElementById('darkModeBtn');
    if(btn) btn.innerText = document.body.classList.contains('dark') ? '☀️' : '🌙';
  }catch(e){}
}

/* NAVIGATION */
function openProfile(){ 
  location = "profile.html"; 
}

function goDashboard(){ 
  location = "dashboard.html"; 
}

function toggleMenu(){
  const sidebar = document.getElementById("sidebar");
  if(!sidebar) return;
  
  const overlay = document.getElementById('sidebarOverlay');
  const isOpen = sidebar.style.left === '0px';

  if(isOpen) {
    sidebar.style.left = '-260px';
    if(overlay) overlay.style.display = 'none';
  } else {
    sidebar.style.left = '0px';
    if(overlay) overlay.style.display = 'block';
  }
}

/* ========== NOTIFICATIONS HELPER ========== */
// Simple non-blocking toast notifications that respect app settings
function _ensureToastContainer(){
  if(document.getElementById('appToastContainer')) return;
  const c = document.createElement('div');
  c.id = 'appToastContainer';
  Object.assign(c.style, {
    position: 'fixed',
    right: '16px',
    bottom: '16px',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    alignItems: 'flex-end',
    pointerEvents: 'none'
  });
  document.body.appendChild(c);
}

function notify(message){
  try{
    const appSettings = JSON.parse(localStorage.appSettings || '{}');
    if(!appSettings.notifications) return; // respect user setting
  }catch(e){ return; }

  _ensureToastContainer();
  const container = document.getElementById('appToastContainer');
  const t = document.createElement('div');
  t.textContent = message;
  Object.assign(t.style, {
    background: 'rgba(20,20,20,0.9)',
    color: 'white',
    padding: '10px 14px',
    borderRadius: '8px',
    boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
    pointerEvents: 'auto',
    maxWidth: '320px'
  });
  container.appendChild(t);
  setTimeout(()=>{
    t.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    t.style.opacity = '0';
    t.style.transform = 'translateY(8px)';
    setTimeout(()=> t.remove(), 450);
  }, 3000);
}