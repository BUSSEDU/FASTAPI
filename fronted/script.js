
const API_URL = "https://fastapi-f9ix.onrender.com";

let token = localStorage.getItem("access_token");

const loginSection = document.getElementById("loginSection");
const appSection = document.getElementById("appSection");
const logoutBtn = document.getElementById("logoutBtn");

function mostrarPanel(autenticado) {
    loginSection.hidden = autenticado;
    appSection.hidden = !autenticado;
    logoutBtn.hidden = !autenticado;
}

function headersJSON() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

// FUNCION PARA PROCESAR RESPUESTAS
async function procesarRespuesta(response) {
    const texto = await response.text();

    let data;

    try {
        data = texto ? JSON.parse(texto) : {};
    } catch {
        data = texto;
    }

    if (!response.ok) {
        throw new Error(
            data?.detail ||
            data?.message ||
            `Error HTTP ${response.status}`
        );
    }

    return data;
}

// INICIAR SESIÓN
document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const loginMessage = document.getElementById("loginMessage");

    loginMessage.textContent = "Iniciando sesión...";

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await procesarRespuesta(response);

        // El backend devuelve el JWT como una cadena
        token = typeof data === "string" ? data : data.access_token;

        if (!token) {
            throw new Error("No se recibió el token JWT");
        }

        localStorage.setItem("access_token", token);

        loginMessage.textContent = "";

        mostrarPanel(true);

        await listarPeliculas();

    } catch (error) {
        console.error("Error en login:", error);

        loginMessage.textContent =
            error instanceof TypeError
                ? "No se pudo conectar con la API. Revisa CORS y Render."
                : error.message;
    }
});

// CONSULTAR PELÍCULAS
async function listarPeliculas() {
    const movieMessage = document.getElementById("movieMessage");

    try {
        const response = await fetch(`${API_URL}/movies`, {
            method: "GET",
            headers: headersJSON()
        });

        const data = await procesarRespuesta(response);

        const tabla = document.getElementById("moviesTable");

        tabla.innerHTML = "";

        data.forEach(pelicula => {
            const fila = document.createElement("tr");

            const valores = [
                pelicula.id,
                pelicula.title,
                pelicula.year,
                pelicula.rating,
                pelicula.category
            ];

            valores.forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor ?? "";
                fila.appendChild(celda);
            });

            const acciones = document.createElement("td");

            const editar = document.createElement("button");
            editar.textContent = "Editar";
            editar.onclick = () => prepararEdicion(pelicula);

            const eliminar = document.createElement("button");
            eliminar.textContent = "Eliminar";
            eliminar.onclick = () => eliminarPelicula(pelicula.id);

            acciones.append(editar, eliminar);
            fila.appendChild(acciones);
            tabla.appendChild(fila);
        });

        movieMessage.textContent = "";

    } catch (error) {
        console.error("Error al consultar películas:", error);

        movieMessage.textContent = error.message;

        if (error.message.includes("401") ||
            error.message.includes("403")) {
            cerrarSesion();
        }
    }
}

// REGISTRAR Y ACTUALIZAR
document.getElementById("movieForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const id = document.getElementById("movieId").value;

    const pelicula = {
        title: document.getElementById("title").value,
        overview: document.getElementById("overview").value,
        year: Number(document.getElementById("year").value),
        rating: Number(document.getElementById("rating").value),
        category: document.getElementById("category").value
    };

    const url = id
        ? `${API_URL}/movies/${id}`
        : `${API_URL}/movies`;

    const method = id ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: headersJSON(),
            body: JSON.stringify(pelicula)
        });

        await procesarRespuesta(response);

        document.getElementById("movieForm").reset();
        document.getElementById("movieId").value = "";

        document.getElementById("formTitle").textContent = "Registrar película";
        document.getElementById("saveBtn").textContent = "Guardar película";
        document.getElementById("cancelBtn").hidden = true;

        document.getElementById("movieMessage").textContent =
            "Operación realizada correctamente.";

        await listarPeliculas();

    } catch (error) {
        console.error("Error al guardar película:", error);
        document.getElementById("movieMessage").textContent = error.message;
    }
});

// PREPARAR EDICIÓN
function prepararEdicion(pelicula) {
    document.getElementById("movieId").value = pelicula.id;
    document.getElementById("title").value = pelicula.title;
    document.getElementById("overview").value = pelicula.overview;
    document.getElementById("year").value = pelicula.year;
    document.getElementById("rating").value = pelicula.rating;
    document.getElementById("category").value = pelicula.category;

    document.getElementById("formTitle").textContent = "Editar película";
    document.getElementById("saveBtn").textContent = "Guardar cambios";
    document.getElementById("cancelBtn").hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// CANCELAR EDICIÓN
document.getElementById("cancelBtn").addEventListener("click", () => {
    document.getElementById("movieForm").reset();
    document.getElementById("movieId").value = "";

    document.getElementById("formTitle").textContent = "Registrar película";
    document.getElementById("saveBtn").textContent = "Guardar película";
    document.getElementById("cancelBtn").hidden = true;
});

// ELIMINAR PELÍCULA
async function eliminarPelicula(id) {
    if (!confirm("¿Deseas eliminar esta película?")) return;

    try {
        const response = await fetch(`${API_URL}/movies/${id}`, {
            method: "DELETE",
            headers: headersJSON()
        });

        await procesarRespuesta(response);

        document.getElementById("movieMessage").textContent =
            "Película eliminada correctamente.";

        await listarPeliculas();

    } catch (error) {
        console.error("Error al eliminar película:", error);
        document.getElementById("movieMessage").textContent = error.message;
    }
}

// ACTUALIZAR LISTA
document.getElementById("refreshBtn").addEventListener("click", listarPeliculas);

// CERRAR SESIÓN
function cerrarSesion() {
    localStorage.removeItem("access_token");
    token = null;

    mostrarPanel(false);

    document.getElementById("moviesTable").innerHTML = "";
}

logoutBtn.addEventListener("click", cerrarSesion);

// RESTAURAR SESIÓN
if (token) {
    mostrarPanel(true);
    listarPeliculas();
} else {
    mostrarPanel(false);
}
