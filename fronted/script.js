
// URL VACÍA: UTILIZA EL MISMO DOMINIO DE RENDER
const API_URL = "";

// RECUPERAR TOKEN
let jwtToken = localStorage.getItem("access_token") || "";

// ELEMENTOS DEL HTML
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const appSection = document.getElementById("appSection");
const logoutBtn = document.getElementById("logoutBtn");
const movieForm = document.getElementById("movieForm");
const moviesTable = document.getElementById("moviesTable");


// FUNCIÓN GENERAL PARA LAS PETICIONES
async function apiRequest(endpoint, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (jwtToken) {
        headers["Authorization"] = `Bearer ${jwtToken}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const text = await response.text();

    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    } catch {
        data = text;
    }

    if (!response.ok) {
        throw new Error(
            data?.detail ||
            data?.message ||
            "Ocurrió un error en la petición"
        );
    }

    return data;
}


// MOSTRAR MENSAJES
function mostrarMensaje(mensaje) {
    if (loginMessage) {
        loginMessage.textContent = mensaje;
    }
}


// MOSTRAR LA APLICACIÓN
function mostrarAplicacion() {
    if (appSection) {
        appSection.style.display = "block";
    }

    const loginSection = document.getElementById("loginSection");

    if (loginSection) {
        loginSection.style.display = "none";
    }
}


// INICIAR SESIÓN
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;

        try {
            const token = await apiRequest("/login", {
                method: "POST",
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            jwtToken = typeof token === "string"
                ? token
                : token.access_token;

            localStorage.setItem("access_token", jwtToken);

            mostrarMensaje("Inicio de sesión correcto");
            mostrarAplicacion();

            await cargarPeliculas();

        } catch (error) {
            mostrarMensaje(error.message);
            console.error("Error de login:", error);
        }
    });
}


// CARGAR PELÍCULAS
async function cargarPeliculas() {
    try {
        const peliculas = await apiRequest("/movies");

        if (!moviesTable) return;

        moviesTable.innerHTML = "";

        peliculas.forEach((movie) => {
            const fila = document.createElement("tr");

            const valores = [
                movie.id,
                movie.title,
                movie.overview,
                movie.year,
                movie.rating,
                movie.category
            ];

            valores.forEach((valor) => {
                const celda = document.createElement("td");
                celda.textContent = valor ?? "";
                fila.appendChild(celda);
            });

            const acciones = document.createElement("td");

            const botonEditar = document.createElement("button");
            botonEditar.textContent = "Editar";
            botonEditar.addEventListener("click", () => {
                editarPelicula(movie);
            });

            const botonEliminar = document.createElement("button");
            botonEliminar.textContent = "Eliminar";
            botonEliminar.addEventListener("click", () => {
                eliminarPelicula(movie.id);
            });

            acciones.appendChild(botonEditar);
            acciones.appendChild(botonEliminar);
            fila.appendChild(acciones);

            moviesTable.appendChild(fila);
        });

    } catch (error) {
        console.error("Error al cargar películas:", error);

        if (error.message.includes("Token") ||
            error.message.includes("Credenciales")) {
            cerrarSesion();
        }
    }
}


// REGISTRAR PELÍCULA
if (movieForm) {
    movieForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const pelicula = {
            title: document.getElementById("title").value,
            overview: document.getElementById("overview").value,
            year: Number(document.getElementById("year").value),
            rating: Number(document.getElementById("rating").value),
            category: document.getElementById("category").value
        };

        try {
            await apiRequest("/movies", {
                method: "POST",
                body: JSON.stringify(pelicula)
            });

            movieForm.reset();

            alert("Película registrada correctamente");

            await cargarPeliculas();

        } catch (error) {
            alert(error.message);
            console.error("Error al registrar:", error);
        }
    });
}


// EDITAR PELÍCULA
async function editarPelicula(movie) {
    const title = prompt("Nuevo título:", movie.title);
    if (title === null) return;

    const overview = prompt("Nueva descripción:", movie.overview);
    if (overview === null) return;

    const year = prompt("Nuevo año:", movie.year);
    if (year === null) return;

    const rating = prompt("Nueva calificación:", movie.rating);
    if (rating === null) return;

    const category = prompt("Nueva categoría:", movie.category);
    if (category === null) return;

    const pelicula = {
        title: title,
        overview: overview,
        year: Number(year),
        rating: Number(rating),
        category: category
    };

    try {
        await apiRequest(`/movies/${movie.id}`, {
            method: "PUT",
            body: JSON.stringify(pelicula)
        });

        alert("Película actualizada correctamente");

        await cargarPeliculas();

    } catch (error) {
        alert(error.message);
        console.error("Error al editar:", error);
    }
}


// ELIMINAR PELÍCULA
async function eliminarPelicula(id) {
    const confirmar = confirm(
        "¿Estás seguro de eliminar esta película?"
    );

    if (!confirmar) return;

    try {
        await apiRequest(`/movies/${id}`, {
            method: "DELETE"
        });

        alert("Película eliminada correctamente");

        await cargarPeliculas();

    } catch (error) {
        alert(error.message);
        console.error("Error al eliminar:", error);
    }
}


// CERRAR SESIÓN
function cerrarSesion() {
    localStorage.removeItem("access_token");
    jwtToken = "";
    location.reload();
}

if (logoutBtn) {
    logoutBtn.addEventListener("click", cerrarSesion);
}


// RECUPERAR SESIÓN AL ABRIR LA PÁGINA
if (jwtToken) {
    mostrarAplicacion();
    cargarPeliculas();
}
