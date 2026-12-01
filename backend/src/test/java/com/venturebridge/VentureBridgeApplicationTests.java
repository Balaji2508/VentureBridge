package com.venturebridge;

import com.venturebridge.modules.auth.AuthDto;
import com.venturebridge.modules.auth.AuthService;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class VentureBridgeApplicationTests {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AuthService authService;

    @Test
    void contextLoads() {
        assertNotNull(userRepository);
        assertNotNull(authService);
    }
}
