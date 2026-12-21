document.addEventListener("DOMContentLoaded", () => {
  const SESION_KEY = "sesion_activa_sgg";
  const GASTOS_KEY = "gastos_sgg";

  // 1. Seguridad de rutas: verificar sesión activa
  const sesionActiva = JSON.parse(localStorage.getItem(SESION_KEY));
  if (!sesionActiva || !sesionActiva.email) {
    window.location.href = "index.html";
    return;
  }

  // Referencias del DOM
  const saludoUsuario = document.getElementById("saludoUsuario");
  const btnLogout = document.getElementById("btnLogout");
  const totalGastadoEl = document.getElementById("totalGastado");

  const form = document.getElementById("gastoForm");
  const idEditInput = document.getElementById("gastoIdEdit");
  const montoInput = document.getElementById("gastoMonto");
  const fechaInput = document.getElementById("gastoFecha");
  const categoriaInput = document.getElementById("gastoCategoria");
  const descripcionInput = document.getElementById("gastoDescripcion");
  const btnGuardar = document.getElementById("btnGuardarGasto");
  const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
  const messageBox = document.getElementById("gastoMessage");

  const tbody = document.getElementById("tablaGastosBody");
  const emptyState = document.getElementById("emptyState");

  const modalEliminar = document.getElementById("modalEliminar");
  const btnConfirmarEliminar = document.getElementById("btnConfirmarEliminar");
  const btnCancelarEliminar = document.getElementById("btnCancelarEliminar");

  let idPendienteEliminar = null;

  // Mostrar correo de la sesión activa
  saludoUsuario.textContent = `Sesión activa: ${sesionActiva.email}`;

  // Cerrar sesión
  btnLogout.addEventListener("click", () => {
    localStorage.removeItem(SESION_KEY);
    window.location.href = "index.html";
  });

  function getGastos() {
    try {
      return JSON.parse(localStorage.getItem(GASTOS_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveGastos(gastos) {
    localStorage.setItem(GASTOS_KEY, JSON.stringify(gastos));
  }

  function mostrarMensaje(texto, tipo) {
    messageBox.textContent = texto;
    messageBox.className = `message ${tipo}`;
  }

  function resetearFormulario() {
    form.reset();
    idEditInput.value = "";
    btnGuardar.textContent = "Guardar Gasto";
    btnCancelarEdicion.hidden = true;
  }

  btnCancelarEdicion.addEventListener("click", () => {
    resetearFormulario();
    mostrarMensaje("", "");
  });

  // RF-06 y RF-09: Renderizar historial y calcular total
  function renderizarGastos() {
    const todos = getGastos();
    const activosUsuario = todos.filter(
      (g) => g.email_usuario === sesionActiva.email && g.estado_activo === true
    );

    tbody.innerHTML = "";
    let total = 0;

    if (activosUsuario.length === 0) {
      emptyState.hidden = false;
    } else {
      emptyState.hidden = true;
      activosUsuario.forEach((gasto) => {
        total += Number(gasto.monto);

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${gasto.fecha}</td>
          <td>${gasto.categoria}</td>
          <td>${gasto.descripcion}</td>
          <td>$${Number(gasto.monto).toFixed(2)}</td>
          <td class="actions-cell">
            <button type="button" class="btn-table-edit" data-id="${gasto.id}" aria-label="Editar gasto">
              Editar
            </button>
            <button type="button" class="btn-table-delete" data-id="${gasto.id}" aria-label="Eliminar gasto">
              Eliminar
            </button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    totalGastadoEl.textContent = `$${total.toFixed(2)}`;

    tbody.querySelectorAll(".btn-table-edit").forEach((btn) => {
      btn.addEventListener("click", () => cargarParaEdicion(btn.getAttribute("data-id")));
    });

    tbody.querySelectorAll(".btn-table-delete").forEach((btn) => {
      btn.addEventListener("click", () => abrirModalEliminar(btn.getAttribute("data-id")));
    });
  }

  // RF-05 (Create) y RF-07 (Update)
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const monto = parseFloat(montoInput.value);
    const fecha = fechaInput.value;
    const categoria = categoriaInput.value;
    const descripcion = descripcionInput.value.trim();

    if (isNaN(monto) || monto <= 0) {
      return mostrarMensaje("El monto debe ser mayor a 0.", "error");
    }

    if (!fecha) {
      return mostrarMensaje("Seleccioná una fecha válida.", "error");
    }

    if (!categoria) {
      return mostrarMensaje("Seleccioná una categoría.", "error");
    }

    if (!descripcion) {
      return mostrarMensaje("Ingresá una descripción.", "error");
    }

    const gastos = getGastos();
    const idEdit = idEditInput.value;

    if (idEdit) {
      const index = gastos.findIndex(
        (g) => String(g.id) === String(idEdit) && g.email_usuario === sesionActiva.email
      );
      if (index !== -1) {
        gastos[index].monto = monto;
        gastos[index].fecha = fecha;
        gastos[index].categoria = categoria;
        gastos[index].descripcion = descripcion;
        saveGastos(gastos);
        mostrarMensaje("Gasto actualizado correctamente.", "success");
      }
    } else {
      const nuevoGasto = {
        id: Date.now(),
        email_usuario: sesionActiva.email,
        monto,
        fecha,
        categoria,
        descripcion,
        estado_activo: true,
      };
      gastos.push(nuevoGasto);
      saveGastos(gastos);
      mostrarMensaje("Gasto registrado con éxito.", "success");
    }

    resetearFormulario();
    renderizarGastos();
  });

  function cargarParaEdicion(id) {
    const gastos = getGastos();
    const gasto = gastos.find(
      (g) => String(g.id) === String(id) && g.email_usuario === sesionActiva.email
    );
    if (!gasto) return;

    idEditInput.value = gasto.id;
    montoInput.value = gasto.monto;
    fechaInput.value = gasto.fecha;
    categoriaInput.value = gasto.categoria;
    descripcionInput.value = gasto.descripcion;

    btnGuardar.textContent = "Actualizar Gasto";
    btnCancelarEdicion.hidden = false;
    mostrarMensaje("", "");
    montoInput.focus();
  }

  // RF-08: Baja Lógica con Modal
  function abrirModalEliminar(id) {
    idPendienteEliminar = id;
    modalEliminar.hidden = false;
  }

  function cerrarModalEliminar() {
    idPendienteEliminar = null;
    modalEliminar.hidden = true;
  }

  btnCancelarEliminar.addEventListener("click", cerrarModalEliminar);

  btnConfirmarEliminar.addEventListener("click", () => {
    if (!idPendienteEliminar) return;

    const gastos = getGastos();
    const index = gastos.findIndex(
      (g) =>
        String(g.id) === String(idPendienteEliminar) &&
        g.email_usuario === sesionActiva.email
    );

    if (index !== -1) {
      gastos[index].estado_activo = false;
      saveGastos(gastos);
      mostrarMensaje("Gasto eliminado correctamente.", "success");
      renderizarGastos();
    }

    cerrarModalEliminar();
  });

  renderizarGastos();
});