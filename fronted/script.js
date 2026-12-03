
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

// INICIAR SESIÓN
document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Error al iniciar sesión");
        }

        // Tu backend devuelve el token como una cadena.
        token = typeof data === "string" ? data : data.access_token;

        if (!token) {
            throw new Error("No se recibió el token JWT");
        }

        localStorage.setItem("access_token", token);

        mostrarPanel(true);
        await listarPeliculas();

    } catch (error) {
        document.getElementById("loginMessage").textContent = error.message;
    }
});

// CONSULTAR PELÍCULAS
async function listarPeliculas() {
    try {
        const response = await fetch(`${API_URL}/movies`, {
            method: "GET",
            headers: headersJSON()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "No se pudieron consultar las películas");
        }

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

    } catch (error) {
        document.getElementById("movieMessage").textContent = error.message;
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
            method,
            headers: headersJSON(),
            body: JSON.stringify(pelicula)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "No se pudo guardar la película");
        }

        document.getElementById("movieForm").reset();
        document.getElementById("movieId").value = "";
        document.getElementById("formTitle").textContent = "Registrar película";
        document.getElementById("saveBtn").textContent = "Guardar película";
        document.getElementById("cancelBtn").hidden = true;
        document.getElementById("movieMessage").textContent =
            "Operación realizada correctamente.";

        await listarPeliculas();

    } catch (error) {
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

    window.scrollTo({ top: 0, behavior: "smooth" });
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

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "No se pudo eliminar");
        }

        await listarPeliculas();

    } catch (error) {
        document.getElementById("movieMessage").textContent = error.message;
    }
}

// ACTUALIZAR LISTA
document.getElementById("refreshBtn").addEventListener("click", listarPeliculas);

// CERRAR SESIÓN
logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("access_token");
    token = null;
    mostrarPanel(false);
});

// RESTAURAR SESIÓN
if (token) {
    mostrarPanel(true);
    listarPeliculas();
} else {
    mostrarPanel(false);
}
