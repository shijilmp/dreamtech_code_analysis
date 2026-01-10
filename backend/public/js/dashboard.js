const token = localStorage.getItem("token");

if (!token) {
  window.location.href = "/";
}

function logout() {
  localStorage.removeItem("token");
  window.location.href = "/";
}
