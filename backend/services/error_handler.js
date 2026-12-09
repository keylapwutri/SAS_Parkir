export const handleError = (res, error, pesan) => {
    console.error("================================");
    console.error("ERROR:", pesan);
    console.error("MESSAGE:", error.message);
    console.error("NAME:", error.name);
    console.error("================================");

    let statusCode = 500;
    let errorMessage = pesan;

    if (error.name === "SequelizeValidationError") {
        statusCode = 400;
        errorMessage = "Data yang dimasukkan tidak valid.";
    } 
    else if (error.name === "SequelizeUniqueConstraintError") {
        statusCode = 409;
        errorMessage = "Data sudah terdaftar.";
    } 
    else if (error.name === "SequelizeForeignKeyConstraintError") {
        statusCode = 400;
        errorMessage = "Data masih memiliki hubungan dengan tabel lain.";
    } 
    else if (error.name === "SequelizeDatabaseError") {
        statusCode = 500;
        errorMessage = "Terjadi kesalahan pada database.";
    }

    return res.status(statusCode).json({
        success: false,
        msg: errorMessage,
        detail: process.env.NODE_ENV === "development"
            ? error.message
            : undefined
    });
};
