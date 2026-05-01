async function loadTransactions() {
  const res = await fetch("http://localhost:3000/transactions");
  const data = await res.json();

  const table = document.getElementById("table");
  table.innerHTML = `
    <tr>
      <th>ID</th>
      <th>Sender</th>
      <th>Receiver</th>
      <th>Amount</th>
      <th>Purpose</th>
      <th>Status</th>
    </tr>
  `;

  data.forEach(tx => {
    let status = tx.flagged ? "🔴 Suspicious" : "🟢 Normal";

    let row = `
      <tr>
        <td>${tx.id}</td>
        <td>${tx.sender}</td>
        <td>${tx.receiver}</td>
        <td>${tx.amount}</td>
        <td>${tx.purpose}</td>
        <td>${status}</td>
      </tr>
    `;

    table.innerHTML += row;
  });
}