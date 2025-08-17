const express = require('express');
const cors = require('cors');
const Joi = require('joi');
const ExcelService = require('./excelService');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Excel service
const excelService = new ExcelService();

// Enhanced validation schema with better error messages
const vehicleSchema = Joi.object({
  vehicle: Joi.object({
    tagName: Joi.string()
      .alphanum()
      .min(1)
      .max(50)
      .required()
      .messages({
        'string.alphanum': 'Tag name must contain only letters and numbers',
        'string.empty': 'Tag name is required',
        'any.required': 'Tag name is required',
        'any.invalid': 'Tag name cannot be undefined'
      }),
    regNo: Joi.string()
      .alphanum()
      .min(1)
      .max(15)
      .required()
      .messages({
        'string.alphanum': 'Registration number must contain only letters and numbers',
        'string.max': 'Registration number cannot exceed 15 characters',
        'any.required': 'Registration number is required',
        'any.invalid': 'Registration number cannot be undefined'
      }),
    imei: Joi.string()
      .pattern(/^\d{1,16}$/)
      .required()
      .messages({
        'string.pattern.base': 'IMEI must contain only numbers (max 16 digits)',
        'any.required': 'IMEI is required',
        'any.invalid': 'IMEI cannot be undefined'
      }),
    trackType: Joi.string()
      .valid('GPS', 'SIM')
      .required()
      .messages({
        'any.only': 'Track type must be either GPS or SIM',
        'any.required': 'Track type is required - Please select GPS or SIM',
        'string.empty': 'Track type is required - Please select GPS or SIM',
        'any.invalid': 'Track type cannot be undefined - Please select GPS or SIM'
      }),
  }).required(),
  driver: Joi.object({
    name: Joi.string()
      .pattern(/^[A-Za-z ]+$/)
      .min(1)
      .max(100)
      .required()
      .messages({
        'string.pattern.base': 'Driver name must contain only letters and spaces',
        'string.empty': 'Driver name is required',
        'any.required': 'Driver name is required',
        'any.invalid': 'Driver name cannot be undefined'
      }),
    mobile: Joi.string()
      .pattern(/^\d{1,10}$/)
      .required()
      .messages({
        'string.pattern.base': 'Mobile number must contain only numbers (max 10 digits)',
        'any.required': 'Mobile number is required',
        'any.invalid': 'Mobile number cannot be undefined'
      }),
    licenceno: Joi.string()
      .alphanum()
      .min(1)
      .max(20)
      .required()
      .messages({
        'string.alphanum': 'License number must contain only letters and numbers',
        'string.max': 'License number cannot exceed 20 characters',
        'any.required': 'License number is required',
        'any.invalid': 'License number cannot be undefined'
      }),
  }).required(),
});

// Helper function to generate unique ID
const generateId = () => {
  const vehicles = excelService.readVehiclesFromExcel();
  const maxId = vehicles.length > 0 ? Math.max(...vehicles.map(v => v.id)) : 0;
  return maxId + 1;
};

// Helper function to find vehicle by ID
const findVehicleById = (id) => {
  const vehicles = excelService.readVehiclesFromExcel();
  return vehicles.find(v => v.id === parseInt(id));
};

// Helper function to check for duplicate registration numbers
const isDuplicateRegNo = (regNo, excludeId = null) => {
  const vehicles = excelService.readVehiclesFromExcel();
  return vehicles.some(v => 
    v.vehicle.regNo.toLowerCase() === regNo.toLowerCase() && 
    v.id !== excludeId
  );
};

// Helper function to check for duplicate IMEI
const isDuplicateIMEI = (imei, excludeId = null) => {
  const vehicles = excelService.readVehiclesFromExcel();
  return vehicles.some(v => 
    v.vehicle.imei === imei && 
    v.id !== excludeId
  );
};

// Helper function to display all vehicles in console
const displayAllVehicles = () => {
  const vehicles = excelService.readVehiclesFromExcel();
  console.log('\n📋 ALL REGISTERED VEHICLES IN EXCEL:');
  console.log('='.repeat(80));
  
  if (vehicles.length === 0) {
    console.log('❌ No vehicles registered yet.');
  } else {
    vehicles.forEach((vehicle, index) => {
      console.log(`${index + 1}. Vehicle ID: ${vehicle.id}`);
      console.log(`   🚗 Tag Name: ${vehicle.vehicle.tagName}`);
      console.log(`   📝 Reg No: ${vehicle.vehicle.regNo}`);
      console.log(`   📱 IMEI: ${vehicle.vehicle.imei}`);
      console.log(`   📍 Track Type: ${vehicle.vehicle.trackType}`);
      console.log(`   👤 Driver: ${vehicle.driver.name}`);
      console.log(`   📞 Mobile: ${vehicle.driver.mobile}`);
      console.log(`   🪪 License: ${vehicle.driver.licenceno}`);
      console.log(`   📅 Created: ${new Date(vehicle.createdAt).toLocaleString()}`);
      console.log('   ' + '-'.repeat(60));
    });
    console.log(`\n📊 Total Vehicles: ${vehicles.length}`);
    console.log(`   GPS Tracking: ${vehicles.filter(v => v.vehicle.trackType === 'GPS').length}`);
    console.log(`   SIM Tracking: ${vehicles.filter(v => v.vehicle.trackType === 'SIM').length}`);
  }
  console.log('='.repeat(80) + '\n');
};

// GET /api/health - Health check endpoint
app.get('/api/health', (req, res) => {
  const excelInfo = excelService.getExcelFileInfo();
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: process.uptime(),
    excelFile: excelInfo
  });
});

// GET /api/vehicles - List all vehicles with optional filtering
app.get('/api/vehicles', (req, res) => {
  try {
    const { trackType, search } = req.query;
    let vehicles = excelService.readVehiclesFromExcel();

    // Filter by track type
    if (trackType && ['GPS', 'SIM'].includes(trackType)) {
      vehicles = vehicles.filter(v => v.vehicle.trackType === trackType);
    }

    // Search functionality
    if (search) {
      const searchLower = search.toLowerCase();
      vehicles = vehicles.filter(v => 
        v.vehicle.tagName.toLowerCase().includes(searchLower) ||
        v.vehicle.regNo.toLowerCase().includes(searchLower) ||
        v.driver.name.toLowerCase().includes(searchLower) ||
        v.driver.mobile.includes(search) ||
        v.driver.licenceno.toLowerCase().includes(searchLower)
      );
    }

    res.json({
      success: true,
      data: vehicles,
      total: vehicles.length,
      filtered: vehicles.length !== excelService.readVehiclesFromExcel().length
    });
  } catch (error) {
    console.error('Error fetching vehicles:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// GET /api/vehicles/:id - Get specific vehicle
app.get('/api/vehicles/:id', (req, res) => {
  try {
    const vehicle = findVehicleById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ 
        success: false, 
        error: 'Vehicle not found' 
      });
    }
    res.json({ success: true, data: vehicle });
  } catch (error) {
    console.error('Error fetching vehicle:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// POST /api/vehicles - Add a new vehicle
app.post('/api/vehicles', (req, res) => {
  try {
    // Pre-process the request body to handle undefined values
    const processedBody = {
      vehicle: {
        tagName: req.body.vehicle?.tagName || '',
        regNo: req.body.vehicle?.regNo || '',
        imei: req.body.vehicle?.imei || '',
        trackType: req.body.vehicle?.trackType || '',
      },
      driver: {
        name: req.body.driver?.name || '',
        mobile: req.body.driver?.mobile || '',
        licenceno: req.body.driver?.licenceno || '',
      },
    };

    const { error, value } = vehicleSchema.validate(processedBody);
    if (error) {
      return res.status(400).json({ 
        success: false, 
        error: error.details[0].message 
      });
    }

    // Check for duplicate registration number
    if (isDuplicateRegNo(value.vehicle.regNo)) {
      return res.status(409).json({ 
        success: false, 
        error: 'Vehicle with this registration number already exists' 
      });
    }

    // Check for duplicate IMEI
    if (isDuplicateIMEI(value.vehicle.imei)) {
      return res.status(409).json({ 
        success: false, 
        error: 'Vehicle with this IMEI already exists' 
      });
    }

    const newVehicle = {
      id: generateId(),
      ...value,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // Save to Excel
    const success = excelService.addVehicleToExcel(newVehicle);
    if (!success) {
      throw new Error('Failed to save vehicle to Excel');
    }
    
    console.log(`✅ NEW VEHICLE ADDED TO EXCEL:`);
    console.log(`   🚗 Tag Name: ${newVehicle.vehicle.tagName}`);
    console.log(`   📝 Reg No: ${newVehicle.vehicle.regNo}`);
    console.log(`   📱 IMEI: ${newVehicle.vehicle.imei}`);
    console.log(`   📍 Track Type: ${newVehicle.vehicle.trackType}`);
    console.log(`   👤 Driver: ${newVehicle.driver.name}`);
    console.log(`   📞 Mobile: ${newVehicle.driver.mobile}`);
    console.log(`   🪪 License: ${newVehicle.driver.licenceno}`);
    console.log(`   📅 Created: ${new Date(newVehicle.createdAt).toLocaleString()}`);
    
    // Display all vehicles after adding new one
    displayAllVehicles();
    
    res.status(201).json({ 
      success: true, 
      message: 'Vehicle registered successfully and saved to Excel', 
      data: newVehicle 
    });
  } catch (error) {
    console.error('Error adding vehicle:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// PUT /api/vehicles/:id - Update vehicle
app.put('/api/vehicles/:id', (req, res) => {
  try {
    const vehicle = findVehicleById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ 
        success: false, 
        error: 'Vehicle not found' 
      });
    }

    // Pre-process the request body to handle undefined values
    const processedBody = {
      vehicle: {
        tagName: req.body.vehicle?.tagName || '',
        regNo: req.body.vehicle?.regNo || '',
        imei: req.body.vehicle?.imei || '',
        trackType: req.body.vehicle?.trackType || '',
      },
      driver: {
        name: req.body.driver?.name || '',
        mobile: req.body.driver?.mobile || '',
        licenceno: req.body.driver?.licenceno || '',
      },
    };

    const { error, value } = vehicleSchema.validate(processedBody);
    if (error) {
      return res.status(400).json({ 
        success: false, 
        error: error.details[0].message 
      });
    }

    // Check for duplicate registration number (excluding current vehicle)
    if (isDuplicateRegNo(value.vehicle.regNo, vehicle.id)) {
      return res.status(409).json({ 
        success: false, 
        error: 'Vehicle with this registration number already exists' 
      });
    }

    // Check for duplicate IMEI (excluding current vehicle)
    if (isDuplicateIMEI(value.vehicle.imei, vehicle.id)) {
      return res.status(409).json({ 
        success: false, 
        error: 'Vehicle with this IMEI already exists' 
      });
    }

    // Update vehicle
    const updatedVehicle = {
      ...vehicle,
      ...value,
      updatedAt: new Date().toISOString()
    };

    // Save to Excel
    const success = excelService.updateVehicleInExcel(updatedVehicle);
    if (!success) {
      throw new Error('Failed to update vehicle in Excel');
    }

    console.log(`🔄 VEHICLE UPDATED IN EXCEL:`);
    console.log(`   🚗 Tag Name: ${updatedVehicle.vehicle.tagName}`);
    console.log(`   📝 Reg No: ${updatedVehicle.vehicle.regNo}`);
    console.log(`   📱 IMEI: ${updatedVehicle.vehicle.imei}`);
    console.log(`   📍 Track Type: ${updatedVehicle.vehicle.trackType}`);
    console.log(`   👤 Driver: ${updatedVehicle.driver.name}`);
    console.log(`   📞 Mobile: ${updatedVehicle.driver.mobile}`);
    console.log(`   🪪 License: ${updatedVehicle.driver.licenceno}`);
    console.log(`   📅 Updated: ${new Date(updatedVehicle.updatedAt).toLocaleString()}`);
    
    // Display all vehicles after update
    displayAllVehicles();

    res.json({ 
      success: true, 
      message: 'Vehicle updated successfully in Excel', 
      data: updatedVehicle 
    });
  } catch (error) {
    console.error('Error updating vehicle:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// DELETE /api/vehicles/:id - Delete vehicle
app.delete('/api/vehicles/:id', (req, res) => {
  try {
    const vehicle = findVehicleById(req.params.id);
    if (!vehicle) {
      return res.status(404).json({ 
        success: false, 
        error: 'Vehicle not found' 
      });
    }

    // Delete from Excel
    const success = excelService.deleteVehicleFromExcel(parseInt(req.params.id));
    if (!success) {
      throw new Error('Failed to delete vehicle from Excel');
    }
    
    console.log(`🗑️ VEHICLE DELETED FROM EXCEL:`);
    console.log(`   🚗 Tag Name: ${vehicle.vehicle.tagName}`);
    console.log(`   📝 Reg No: ${vehicle.vehicle.regNo}`);
    console.log(`   📍 Track Type: ${vehicle.vehicle.trackType}`);
    console.log(`   👤 Driver: ${vehicle.driver.name}`);
    
    // Display all vehicles after deletion
    displayAllVehicles();

    res.json({ 
      success: true, 
      message: 'Vehicle deleted successfully from Excel', 
      data: vehicle 
    });
  } catch (error) {
    console.error('Error deleting vehicle:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// GET /api/stats - Get fleet statistics
app.get('/api/stats', (req, res) => {
  try {
    const vehicles = excelService.readVehiclesFromExcel();
    const stats = {
      totalVehicles: vehicles.length,
      gpsVehicles: vehicles.filter(v => v.vehicle.trackType === 'GPS').length,
      simVehicles: vehicles.filter(v => v.vehicle.trackType === 'SIM').length,
      totalDrivers: vehicles.length, // Assuming 1 driver per vehicle
      recentAdditions: vehicles
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
        .map(v => ({
          id: v.id,
          tagName: v.vehicle.tagName,
          driverName: v.driver.name,
          createdAt: v.createdAt
        })),
      excelFileInfo: excelService.getExcelFileInfo()
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// GET /api/excel/download - Download Excel file
app.get('/api/excel/download', (req, res) => {
  try {
    const fileBuffer = excelService.getExcelFileBuffer();
    if (!fileBuffer) {
      return res.status(404).json({ 
        success: false, 
        error: 'Excel file not found' 
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=fleet_data.xlsx');
    res.send(fileBuffer);
  } catch (error) {
    console.error('Error downloading Excel file:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// GET /api/excel/info - Get Excel file information
app.get('/api/excel/info', (req, res) => {
  try {
    const info = excelService.getExcelFileInfo();
    res.json({ success: true, data: info });
  } catch (error) {
    console.error('Error getting Excel file info:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// GET /api/vehicles/display - Display all vehicles in console (for debugging)
app.get('/api/vehicles/display', (req, res) => {
  displayAllVehicles();
  res.json({ 
    success: true, 
    message: 'All vehicles displayed in console. Check backend logs.' 
  });
});

// Legacy endpoint for backward compatibility
app.get('/vehicles', (req, res) => {
  const vehicles = excelService.readVehiclesFromExcel();
  res.json(vehicles);
});

app.post('/vehicles', (req, res) => {
  // Redirect to new endpoint
  req.url = '/api/vehicles';
  app._router.handle(req, res);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚗 Fleet Management API with Excel Storage running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📋 API Documentation:`);
  console.log(`   GET  /api/vehicles - List all vehicles`);
  console.log(`   POST /api/vehicles - Add new vehicle (saves to Excel)`);
  console.log(`   GET  /api/vehicles/:id - Get specific vehicle`);
  console.log(`   PUT  /api/vehicles/:id - Update vehicle (updates Excel)`);
  console.log(`   DELETE /api/vehicles/:id - Delete vehicle (removes from Excel)`);
  console.log(`   GET  /api/stats - Get fleet statistics`);
  console.log(`   GET  /api/excel/download - Download Excel file`);
  console.log(`   GET  /api/excel/info - Get Excel file information`);
  console.log(`   GET  /api/vehicles/display - Display all vehicles in console`);
  console.log(`📁 Excel file location: ${excelService.excelFilePath}`);
  
  // Display all vehicles on server start
  console.log('\n🚀 Server started. Current vehicles in Excel:');
  displayAllVehicles();
}); 