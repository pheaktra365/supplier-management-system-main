document.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  const message = document.querySelector("[role=alert]");
  message.textContent = "Signing in…";
  try {
    const response = await fetch("/api/login", {method:"POST",
      headers:{"Content-Type":"application/json","X-SupplyDesk":"1"},
      body:JSON.stringify(Object.fromEntries(new FormData(event.target)))});
    if(response.ok) return location.replace("/#overview");
    message.textContent = (await response.json()).message;
  } catch { message.textContent = "Unable to reach the server. Try again."; }
};
